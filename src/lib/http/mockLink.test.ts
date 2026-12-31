import { describe, expect, it } from 'vitest';

import { createMockPost, mergeMocks } from './mockLink';

describe('mock link (VITE_API=mock)', () => {
  it('answers from the contract SDL, module mocks first', async () => {
    const post = createMockPost({ base: { Query: { health: () => 'mocked' } } });
    const body = await post<{ health: string }>('query { health }', {});
    expect(body.errors).toBeUndefined();
    expect(body.data?.health).toBe('mocked');
  });

  it('fills fields no module answers with contract-typed values', async () => {
    const post = createMockPost({});
    const body = await post<{ search: { type: string; title: string }[] }>(
      'query { search(q: "ab") { type title } }',
      {},
    );
    expect(body.errors).toBeUndefined();
    expect(Array.isArray(body.data?.search)).toBe(true);
  });

  it('record owners are UserRef {id, name}: no role or team on a record (DECISIONS 16)', async () => {
    const post = createMockPost({});
    const ok = await post<{ contact: { owner: { id: string; name: string } } }>(
      'query { contact(id: "c1") { owner { id name } } }',
      {},
    );
    expect(ok.errors).toBeUndefined();
    expect(typeof ok.data?.contact.owner.name).toBe('string');
    const roleKey = await post('query { deal(id: "d1") { owner { roleKey } } }', {});
    expect(roleKey.errors?.[0]?.message).toContain('roleKey');
    const team = await post(
      'query { ticket(id: "t1") { ticket { assignee { team } } messages { author { name } } } }',
      {},
    );
    expect(team.errors?.[0]?.message).toContain('team');
  });

  it('refuses a document the contract does not have, with a code', async () => {
    const body = await createMockPost({})('query { notAField }', {});
    expect(body.errors?.[0]?.extensions?.code).toBe('INTERNAL_ERROR');
    expect(body.errors?.[0]?.message).toContain('notAField');
  });

  it('two modules answering one root field is a bug', () => {
    expect(() =>
      mergeMocks({ a: { Query: { health: () => 'a' } }, b: { Query: { health: () => 'b' } } }),
    ).toThrow('mock: Query.health answered twice (b)');
  });
});
