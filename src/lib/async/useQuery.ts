import { getCurrentScope, onScopeDispose, ref, shallowRef, toValue, watch } from 'vue';
import type { MaybeRefOrGetter, Ref, ShallowRef } from 'vue';

import { toGraphqlError, type GraphqlError } from '../errors/graphqlError';

export interface QueryState<TData> {
  data: ShallowRef<TData | undefined>;
  error: ShallowRef<GraphqlError | undefined>;
  loading: Ref<boolean>;
  refetch: () => Promise<void>;
}

/**
 * Page-local read: runs `fn(args)` now and again whenever `args` changes (compared by value).
 * `args` resolving to null skips the call (e.g. a route param not there yet). A slower earlier
 * response never overwrites a newer one. Data from the previous args stays until the new
 * response arrives, so a page does not flash empty while paging.
 */
export function useQuery<TData, TArgs = undefined>(
  fn: (args: TArgs) => Promise<TData>,
  args?: MaybeRefOrGetter<TArgs | null>,
): QueryState<TData> {
  const data = shallowRef<TData>();
  const error = shallowRef<GraphqlError>();
  const loading = ref(false);
  let latest = 0;
  let stopped = false;

  async function run(): Promise<void> {
    const current = args === undefined ? (undefined as TArgs) : toValue(args);
    const ticket = ++latest;
    if (current === null) {
      loading.value = false;
      return;
    }
    loading.value = true;
    try {
      const result = await fn(current);
      if (ticket !== latest || stopped) return;
      data.value = result;
      error.value = undefined;
    } catch (thrown) {
      if (ticket !== latest || stopped) return;
      error.value = toGraphqlError(thrown);
    } finally {
      if (ticket === latest) loading.value = false;
    }
  }

  watch(() => JSON.stringify(args === undefined ? null : toValue(args)), run, { immediate: true });
  if (getCurrentScope()) onScopeDispose(() => (stopped = true));

  return { data, error, loading, refetch: run };
}
