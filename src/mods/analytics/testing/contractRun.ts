// Test helper: run a document against the contract SDL with one module's mock answers (the same
// answers mock mode uses), so a mock or a document that drifts from the contract fails a test.
// Test-only: imported by *.test.ts files, never by the app.
import { makeExecutableSchema } from '@graphql-tools/schema';
import { graphql } from 'graphql';

import { CONTRACT_SDL } from '@/generated/sdl';
import type { ModuleMocks } from '@/lib/registry/mocks';

type Answer = (args: Record<string, unknown>) => unknown;

export function contractRunner(mocks: ModuleMocks) {
  const wrap = (root: Record<string, unknown> = {}) =>
    Object.fromEntries(
      Object.entries(root).map(([field, fn]) => [
        field,
        (_: unknown, args: Record<string, unknown>) => (fn as Answer)(args),
      ]),
    );
  const schema = makeExecutableSchema({
    typeDefs: CONTRACT_SDL,
    resolvers: { Query: wrap(mocks.Query), Mutation: wrap(mocks.Mutation) },
  });
  return async <T>(doc: { toString(): string }, variables: Record<string, unknown> = {}) => {
    const result = await graphql({ schema, source: doc.toString(), variableValues: variables });
    return {
      data: (result.data ?? undefined) as T | undefined,
      errors: result.errors?.map((e) => ({ message: e.message, code: e.extensions.code })),
    };
  };
}
