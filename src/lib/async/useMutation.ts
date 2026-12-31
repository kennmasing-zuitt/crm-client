import { computed, ref, shallowRef } from 'vue';
import type { ComputedRef, Ref, ShallowRef } from 'vue';

import { toGraphqlError, type GraphqlError } from '../errors/graphqlError';
import { mapFieldErrors, type FieldErrors } from '../forms/fieldErrors';

export type MutationResult<TData> = { ok: true; data: TData } | { ok: false; error: GraphqlError };

export interface MutationState<TArgs extends unknown[], TData> {
  run: (...args: TArgs) => Promise<MutationResult<TData>>;
  loading: Ref<boolean>;
  error: ShallowRef<GraphqlError | undefined>;
  /** `extensions.fields` keyed for the form; empty until a submit fails. */
  fieldErrors: ComputedRef<FieldErrors>;
  reset: () => void;
}

/**
 * Page-local write. `run` never rejects: it resolves `{ ok, data | error }` and mirrors the
 * failure in `error`. A second `run` while one is in flight is refused (double submit).
 */
export function useMutation<TArgs extends unknown[], TData>(
  fn: (...args: TArgs) => Promise<TData>,
  options: { fieldPrefix?: string } = {},
): MutationState<TArgs, TData> {
  const loading = ref(false);
  const error = shallowRef<GraphqlError>();
  const fieldErrors = computed(() => mapFieldErrors(error.value, options.fieldPrefix));
  let inFlight: Promise<MutationResult<TData>> | undefined;

  async function execute(args: TArgs): Promise<MutationResult<TData>> {
    loading.value = true;
    error.value = undefined;
    try {
      return { ok: true, data: await fn(...args) };
    } catch (thrown) {
      error.value = toGraphqlError(thrown);
      return { ok: false, error: error.value };
    } finally {
      loading.value = false;
      inFlight = undefined;
    }
  }

  function run(...args: TArgs): Promise<MutationResult<TData>> {
    inFlight ??= execute(args);
    return inFlight;
  }

  return { run, loading, error, fieldErrors, reset: () => (error.value = undefined) };
}
