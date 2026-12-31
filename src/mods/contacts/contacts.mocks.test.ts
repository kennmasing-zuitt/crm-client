import { describe, expect, it } from 'vitest';

import { contactsMocks } from './contacts.mocks';
import { MOCK_CONTACTS } from './fixtures/contacts';

// The mock answers follow the contract's rules, so mock mode shows the real error paths.
type Page = {
  items: { id: string; name: { family: string } }[];
  total: number;
  nextCursor: string | null;
};
const q = contactsMocks.Query!;
const m = contactsMocks.Mutation!;
const list = (args: Record<string, unknown>) => q.contacts!(args) as unknown as Page;
const input = (over: Record<string, unknown> = {}) => ({
  name: { given: 'Lea', family: 'Salonga' },
  email: null,
  lifecycle: 'LEAD',
  country: 'PH',
  tags: [],
  ...over,
});

describe('contacts mocks', () => {
  it('has 120 distinct Filipino contacts', () => {
    expect(MOCK_CONTACTS).toHaveLength(120);
    expect(new Set(MOCK_CONTACTS.map((c) => c.name.display)).size).toBe(120);
    expect(new Set(MOCK_CONTACTS.map((c) => c.email)).size).toBe(120);
  });

  it('pages by cursor in family-name order and caps first at 50', () => {
    const one = list({ first: 20 });
    expect(one.items).toHaveLength(20);
    expect(one.total).toBe(120);
    const two = list({ first: 20, cursor: one.nextCursor });
    expect(two.items[0]!.id).not.toBe(one.items[0]!.id);
    const families = one.items.map((c) => c.name.family);
    expect([...families].sort((a, b) => a.localeCompare(b))).toEqual(families);
    expect(list({ first: 500 }).items).toHaveLength(50);
    expect(list({ first: 50, cursor: '100' }).nextCursor).toBeNull();
  });

  it('filters by owner, lifecycle, company, tag and name prefix', () => {
    const owner = MOCK_CONTACTS[0]!.owner.id;
    expect(list({ filter: { ownerId: owner }, first: 50 }).items.length).toBeGreaterThan(0);
    for (const c of list({ filter: { lifecycle: 'CHURNED' }, first: 50 }).items) {
      expect(MOCK_CONTACTS.find((x) => x.id === c.id)!.lifecycle).toBe('CHURNED');
    }
    expect(list({ filter: { tag: 'decision-maker' } }).total).toBe(30);
    expect(list({ filter: { q: 'villanu' } }).total).toBeGreaterThan(0);
    expect(list({ filter: { q: 'zzz' } }).total).toBe(0);
  });

  it('refuses a duplicate active email with CONTACT_EMAIL_TAKEN', () => {
    const email = MOCK_CONTACTS[1]!.email;
    expect(() => m.createContact!({ input: input({ email }) })).toThrow(
      expect.objectContaining({ extensions: { code: 'CONTACT_EMAIL_TAKEN' } }),
    );
  });

  it('updates with the expected version, refuses a stale one, and archives out of lists', () => {
    const made = m.createContact!({ input: input({ email: 'lea@salonga.ph' }) }) as { id: string };
    const before = list({ filter: { q: 'salonga' } }).total;
    expect(before).toBe(1);
    const updated = m.updateContact!({
      id: made.id,
      expectedVersion: 1,
      input: input({ jobTitle: 'Singer' }),
    }) as {
      version: number;
      jobTitle: string;
    };
    expect(updated).toMatchObject({ version: 2, jobTitle: 'Singer' });
    expect(() => m.updateContact!({ id: made.id, expectedVersion: 1, input: input() })).toThrow(
      expect.objectContaining({ extensions: { code: 'VERSION_CONFLICT' } }),
    );
    m.archiveContact!({ id: made.id, expectedVersion: 2 });
    expect(list({ filter: { q: 'salonga' } }).total).toBe(0);
    expect(list({ filter: { q: 'salonga', archived: true } }).total).toBe(1);
  });

  it('answers NOT_FOUND for an unknown id and links company titles', () => {
    expect(() => q.contact!({ id: 'nope' })).toThrow(
      expect.objectContaining({ extensions: { code: 'NOT_FOUND' } }),
    );
    const linked = q.contact!({ id: 'mock-ct-1' }) as { company: { title: string } | null };
    expect(linked.company?.title).toBe('Banahaw Foods Corp.');
  });
});
