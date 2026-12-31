// Dev-only mock link (VITE_API=mock): an executable schema built from the composed contract SDL,
// filled by @graphql-tools/mock, with each module's <m>.mocks.ts answers on top. main.ts loads it
// with a dynamic import behind import.meta.env.DEV, so it never reaches the production build.
import { addMocksToSchema } from '@graphql-tools/mock';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { graphql, type GraphQLSchema } from 'graphql';

import { CONTRACT_SDL } from '@/generated/sdl';

import type { GraphqlErrorItem } from '../errors/graphqlError';
import type { Body } from './client';
import type { ModuleMocks } from '../registry/mocks';

type Resolver = (root: unknown, args: Record<string, unknown>) => unknown;
type MockResolvers = Parameters<typeof addMocksToSchema>[0]['resolvers'];

/** Every module's answers merged by root type. Two modules answering one field is a bug. */
export function mergeMocks(modules: Readonly<Record<string, ModuleMocks>>) {
  const merged: Record<'Query' | 'Mutation', Record<string, Resolver>> = {
    Query: {},
    Mutation: {},
  };
  for (const [name, mocks] of Object.entries(modules)) {
    for (const root of ['Query', 'Mutation'] as const) {
      for (const [field, fn] of Object.entries(mocks[root] ?? {})) {
        if (merged[root][field]) throw new Error(`mock: ${root}.${field} answered twice (${name})`);
        const answer = fn as (args: Record<string, unknown>) => unknown;
        merged[root][field] = (_root, args) => answer(args);
      }
    }
  }
  return merged;
}

/** A schema answering from the contract: module mocks first, generated values for the rest. */
export function mockSchema(modules: Readonly<Record<string, ModuleMocks>>): GraphQLSchema {
  return addMocksToSchema({
    schema: makeExecutableSchema({ typeDefs: CONTRACT_SDL }),
    mocks: {
      DateTime: () => '2027-01-04T01:30:00.000Z',
      Date: () => '2027-01-04',
      Centavos: () => 12_500_000,
    },
    resolvers: mergeMocks(modules) as unknown as MockResolvers,
  });
}

/** The transport gql() uses in mock mode (installed by main.ts through setTransport). */
export function createMockPost(modules: Readonly<Record<string, ModuleMocks>>) {
  const schema = mockSchema(modules);
  return async function mockPost<TData>(query: string, variables: unknown): Promise<Body<TData>> {
    const result = await graphql({
      schema,
      source: query,
      variableValues: (variables ?? {}) as Record<string, unknown>,
    });
    const errors: GraphqlErrorItem[] | undefined = result.errors?.map((e) => ({
      message: e.message,
      extensions: { code: (e.extensions.code as string | undefined) ?? 'INTERNAL_ERROR' },
    }));
    return { data: (result.data ?? null) as TData | null, errors };
  };
}
