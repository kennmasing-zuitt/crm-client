import { GraphQLError } from 'graphql';

import type { ModuleMocks } from '@/lib/registry/mocks';
import { mockOrder } from '@/lib/registry/mockSort';

import { MOCK_COMPANIES, MOCK_OWNERS } from './fixtures/companies';

// Mock-mode answers (VITE_API=mock, development only): an in-memory copy of the fixtures with
// the contract's rules: archived companies leave lists, unique normalised name, optimistic version.
type Row = (typeof MOCK_COMPANIES)[number];
const rows: Row[] = MOCK_COMPANIES.map((c) => ({ ...c }));
let created = 0;

const fail = (code: string, message: string) => new GraphQLError(message, { extensions: { code } });
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().normalize('NFC') : null);
const key = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '');

interface Filter {
  q?: string | null;
  ownerId?: string | null;
  industry?: string | null;
  size?: string | null;
  archived?: boolean | null;
}
function matches(c: Row, f: Filter): boolean {
  const q = (f.q ?? '').trim().toLowerCase();
  const words = `${c.name} ${c.domain ?? ''}`.toLowerCase().split(/\s+/);
  return (
    c.archived === Boolean(f.archived) &&
    (!q || words.some((w) => w.startsWith(q))) &&
    (!f.ownerId || c.owner.id === f.ownerId) &&
    (!f.industry || c.industry === f.industry) &&
    (!f.size || c.size === f.size)
  );
}
function find(id: unknown): Row {
  const row = rows.find((c) => c.id === id);
  if (!row) throw fail('NOT_FOUND', 'Company not found.');
  return row;
}
function apply(row: Row, input: Record<string, unknown>) {
  const name = str(input.name) ?? '';
  if (rows.some((c) => c.id !== row.id && !c.archived && key(c.name) === key(name))) {
    throw fail('COMPANY_NAME_TAKEN', 'Another company already has this name.');
  }
  Object.assign(row, {
    name,
    domain: str(input.domain),
    industry: str(input.industry) as Row['industry'],
    size: str(input.size) as Row['size'],
    city: str(input.city),
    province: str(input.province),
    phone: str(input.phone),
    owner: MOCK_OWNERS.find((o) => o.id === input.ownerId) ?? row.owner,
    updatedAt: new Date().toISOString(),
  });
}
function bump(row: Row, expected: unknown) {
  if (row.version !== expected) {
    throw fail('VERSION_CONFLICT', 'This company was changed by someone else. Reload to see it.');
  }
  row.version += 1;
}

export const companiesMocks: ModuleMocks = {
  Query: {
    companies: ({ filter, sort, cursor, first }) => {
      const size = Math.min(Math.max(Number(first ?? 20), 1), 50);
      const at = Number(cursor ?? 0) || 0;
      const all = rows
        .filter((c) => matches(c, (filter ?? {}) as Filter))
        .sort(mockOrder(sort, (a, b) => a.name.localeCompare(b.name)));
      const next = at + size < all.length ? String(at + size) : null;
      return { items: all.slice(at, at + size), total: all.length, nextCursor: next };
    },
    company: ({ id }) => find(id),
  },
  Mutation: {
    createCompany: ({ input }) => {
      created += 1;
      const now = new Date().toISOString();
      const row: Row = {
        ...MOCK_COMPANIES[0]!,
        id: `mock-co-new-${created}`,
        owner: MOCK_OWNERS[1]!,
        lastActivityAt: null,
        version: 1,
        createdAt: now,
      };
      apply(row, input as Record<string, unknown>);
      rows.push(row);
      return row;
    },
    updateCompany: ({ id, expectedVersion, input }) => {
      const row = find(id);
      const before = { ...row };
      bump(row, expectedVersion);
      try {
        apply(row, input as Record<string, unknown>);
      } catch (error) {
        Object.assign(row, before);
        throw error;
      }
      return row;
    },
    archiveCompany: ({ id, expectedVersion }) => {
      const row = find(id);
      bump(row, expectedVersion);
      row.archived = true;
      return row;
    },
  },
};
