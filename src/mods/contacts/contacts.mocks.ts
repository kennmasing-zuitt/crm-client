import { GraphQLError } from 'graphql';

import type { ModuleMocks } from '@/lib/registry/mocks';
import { mockOrder } from '@/lib/registry/mockSort';

import { companyTitle, MOCK_CONTACTS, MOCK_OWNERS } from './fixtures/contacts';

// Mock-mode answers (VITE_API=mock, development only): an in-memory copy of the fixtures, so
// list, record, create, edit and archive can be walked without a server. Same rules as the
// contract: archived contacts leave lists, duplicate active email, optimistic version.
type Row = (typeof MOCK_CONTACTS)[number];
const rows: Row[] = MOCK_CONTACTS.map((c) => ({ ...c }));
let created = 0;

const fail = (code: string, message: string) => new GraphQLError(message, { extensions: { code } });
const view = (c: Row) => {
  const title = companyTitle(c.companyId);
  return { ...c, company: title ? { type: 'COMPANY' as const, id: c.companyId!, title } : null };
};
const nfc = (s: unknown) => (typeof s === 'string' ? s.trim().normalize('NFC') : '');
const str = (v: unknown) => (typeof v === 'string' && v ? v : null);

interface Filter {
  q?: string | null;
  ownerId?: string | null;
  lifecycle?: string | null;
  companyId?: string | null;
  tag?: string | null;
  archived?: boolean | null;
}
function matches(c: Row, f: Filter): boolean {
  const q = nfc(f.q).toLowerCase();
  const words = `${c.name.given} ${c.name.family} ${c.email ?? ''} ${c.phone ?? ''}`.toLowerCase();
  return (
    c.archived === Boolean(f.archived) &&
    (!q || words.split(/\s+/).some((w) => w.startsWith(q))) &&
    (!f.ownerId || c.owner.id === f.ownerId) &&
    (!f.lifecycle || c.lifecycle === f.lifecycle) &&
    (!f.companyId || c.companyId === f.companyId) &&
    (!f.tag || c.tags.includes(f.tag))
  );
}
const byName = (a: Row, b: Row) =>
  a.name.family.localeCompare(b.name.family) || a.name.given.localeCompare(b.name.given);

function find(id: unknown): Row {
  const row = rows.find((c) => c.id === id);
  if (!row) throw fail('NOT_FOUND', 'Contact not found.');
  return row;
}
function apply(row: Row, input: Record<string, unknown>) {
  const name = (input.name ?? {}) as Record<string, unknown>;
  const email = nfc(input.email).toLowerCase() || null;
  if (email && rows.some((c) => c.id !== row.id && !c.archived && c.email === email)) {
    throw fail('CONTACT_EMAIL_TAKEN', 'Another contact already uses this email address.');
  }
  const parts = [name.given, name.middle, name.family, name.suffix].map(nfc).filter(Boolean);
  Object.assign(row, {
    name: {
      given: nfc(name.given),
      middle: str(nfc(name.middle)),
      family: nfc(name.family),
      suffix: str(nfc(name.suffix)),
      display: parts.join(' '),
    },
    email,
    phone: str(input.phone),
    jobTitle: str(input.jobTitle),
    companyId: str(input.companyId),
    owner: MOCK_OWNERS.find((o) => o.id === input.ownerId) ?? row.owner,
    lifecycle: (str(input.lifecycle) ?? 'LEAD') as Row['lifecycle'],
    source: str(input.source) as Row['source'],
    birthDate: str(input.birthDate),
    gender: str(input.gender) as Row['gender'],
    city: str(input.city),
    province: str(input.province),
    country: str(input.country) ?? 'PH',
    tags: Array.isArray(input.tags) ? (input.tags as string[]) : [],
    updatedAt: new Date().toISOString(),
  });
}
function bump(row: Row, expected: unknown) {
  if (row.version !== expected) {
    throw fail('VERSION_CONFLICT', 'This contact was changed by someone else. Reload to see it.');
  }
  row.version += 1;
}

export const contactsMocks: ModuleMocks = {
  Query: {
    contacts: ({ filter, sort, cursor, first }) => {
      const size = Math.min(Math.max(Number(first ?? 20), 1), 50);
      const at = Number(cursor ?? 0) || 0;
      const all = rows
        .filter((c) => matches(c, (filter ?? {}) as Filter))
        .sort(mockOrder(sort, byName));
      const next = at + size < all.length ? String(at + size) : null;
      return { items: all.slice(at, at + size).map(view), total: all.length, nextCursor: next };
    },
    contact: ({ id }) => view(find(id)),
  },
  Mutation: {
    createContact: ({ input }) => {
      created += 1;
      const now = new Date().toISOString();
      const row: Row = {
        ...MOCK_CONTACTS[0]!,
        id: `mock-ct-new-${created}`,
        owner: MOCK_OWNERS[1]!,
        lastActivityAt: null,
        version: 1,
        createdAt: now,
      };
      apply(row, input as Record<string, unknown>);
      rows.push(row);
      return view(row);
    },
    updateContact: ({ id, expectedVersion, input }) => {
      const row = find(id);
      const before = { ...row };
      bump(row, expectedVersion);
      try {
        apply(row, input as Record<string, unknown>);
      } catch (error) {
        Object.assign(row, before);
        throw error;
      }
      return view(row);
    },
    archiveContact: ({ id, expectedVersion }) => {
      const row = find(id);
      bump(row, expectedVersion);
      row.archived = true;
      return view(row);
    },
    setContactCompany: ({ id, expectedVersion, companyId }) => {
      const row = find(id);
      bump(row, expectedVersion);
      row.companyId = str(companyId);
      return view(row);
    },
  },
};
