// Mock mode only (imported by <m>.mocks.ts files): the contract's list orders for contacts and
// companies (NAME_ASC, LAST_ACTIVITY_DESC with never-active last, CREATED_DESC), each ending on
// the name and then the id as the server's keyset does.
export type MockListSort = 'NAME_ASC' | 'LAST_ACTIVITY_DESC' | 'CREATED_DESC';

interface Sortable {
  id: string;
  lastActivityAt?: string | null;
  createdAt: string;
}

const newestFirst = (a?: string | null, b?: string | null) => {
  if (a === b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a < b ? 1 : -1;
};

export function mockOrder<T extends Sortable>(sort: unknown, byName: (a: T, b: T) => number) {
  return (a: T, b: T): number => {
    const first =
      sort === 'LAST_ACTIVITY_DESC'
        ? newestFirst(a.lastActivityAt, b.lastActivityAt)
        : sort === 'CREATED_DESC'
          ? newestFirst(a.createdAt, b.createdAt)
          : 0;
    return first || byName(a, b) || a.id.localeCompare(b.id);
  };
}
