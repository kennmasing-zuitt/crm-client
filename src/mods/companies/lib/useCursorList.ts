import { computed, ref, watch, type ComputedRef } from 'vue';

import { useQuery, type QueryState } from '@/lib/async/useQuery';

interface CursorPage<T> {
  items: readonly T[];
  total: number;
  nextCursor?: string | null;
}

export interface CursorList<T, P extends CursorPage<T>> {
  query: QueryState<P>;
  page: ComputedRef<number>;
  pageCount: ComputedRef<number>;
  next: () => void;
  previous: () => void;
}

/**
 * Previous/next paging over a cursor connection. The cursor of every page seen is kept, so
 * Previous never asks twice; a new filter starts again at page 1.
 */
export function useCursorList<T, F, P extends CursorPage<T>>(
  fetch: (args: { filter: F; cursor: string | null; first: number }) => Promise<P>,
  filter: () => F | null,
  size: number,
): CursorList<T, P> {
  const at = ref(1);
  const cursors = ref<(string | null)[]>([null]);
  const key = computed(() => JSON.stringify(filter()));
  watch(key, () => {
    at.value = 1;
    cursors.value = [null];
  });
  const query = useQuery(fetch, () => {
    const current = filter();
    if (current === null) return null;
    return { filter: current, cursor: cursors.value[at.value - 1] ?? null, first: size };
  });
  const total = computed(() => query.data.value?.total ?? 0);
  return {
    query,
    page: computed(() => at.value),
    pageCount: computed(() => Math.max(1, Math.ceil(total.value / size))),
    next() {
      const cursor = query.data.value?.nextCursor;
      if (!cursor || query.loading.value) return;
      cursors.value[at.value] = cursor;
      at.value += 1;
    },
    previous() {
      if (at.value > 1 && !query.loading.value) at.value -= 1;
    },
  };
}
