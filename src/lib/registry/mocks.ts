import type { Mutation, Query } from '@/generated/schema';

/** A mock answer: the generated result type with every field optional (the mock layer fills in the rest). */
export type MockValue<T> = T extends readonly (infer U)[]
  ? MockValue<U>[]
  : T extends object
    ? { [K in keyof T]?: MockValue<T[K]> }
    : T;

type Resolvers<Root> = {
  [K in Exclude<keyof Root, '__typename'>]?: (
    args: Record<string, unknown>,
  ) => MockValue<Root[K]> | Promise<MockValue<Root[K]>>;
};

/**
 * One module's <m>.mocks.ts: answers for its own root fields in mock mode (VITE_API=mock). The
 * return types come from codegen, so a mock cannot drift from the contract SDL; fields a mock
 * leaves out are filled by @graphql-tools/mock.
 */
export interface ModuleMocks {
  Query?: Resolvers<Query>;
  Mutation?: Resolvers<Mutation>;
}
