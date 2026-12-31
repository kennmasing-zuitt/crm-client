import { addMocksToSchema } from '@graphql-tools/mock';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { graphql } from 'graphql';
import { vi } from 'vitest';

import { CONTRACT_SDL } from '@/generated/sdl';
import type { ModuleMocks } from '@/lib/registry/mocks';

// Unit tests answer the real gql() client's fetch from the contract SDL plus the given module
// mocks (generated values for everything else), so documents, variables and error codes are
// checked against the contract without a server and without importing src/lib/http.
type Answer = (args: Record<string, unknown>) => unknown;

export function stubContractFetch(mocks: ModuleMocks): void {
  const resolvers: Record<
    string,
    Record<string, (root: unknown, args: Record<string, unknown>) => unknown>
  > = {};
  for (const root of ['Query', 'Mutation'] as const) {
    resolvers[root] = {};
    for (const [field, fn] of Object.entries(mocks[root] ?? {}))
      resolvers[root][field] = (_root, args) => (fn as Answer)(args);
  }
  const schema = addMocksToSchema({
    schema: makeExecutableSchema({ typeDefs: CONTRACT_SDL }),
    mocks: {
      DateTime: () => '2027-01-04T01:30:00.000Z',
      Date: () => '2027-01-04',
      Centavos: () => 0,
    },
    resolvers,
  });
  vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
    const { query, variables } = JSON.parse(init.body) as {
      query: string;
      variables?: Record<string, unknown>;
    };
    const result = await graphql({ schema, source: query, variableValues: variables ?? {} });
    const errors = result.errors?.map((e) => ({
      message: e.message,
      extensions: {
        code: (e.extensions.code as string | undefined) ?? 'INTERNAL_ERROR',
        ...e.extensions,
      },
    }));
    return new Response(JSON.stringify({ data: result.data ?? null, errors }), {
      headers: { 'content-type': 'application/json' },
    });
  });
}
