import { ref, shallowRef, type Ref } from 'vue';

import type { MutationResult } from './useMutation';

/** The server wants a fresh authenticator code for this write (graft 4). */
export const STEP_UP_REQUIRED = 'STEP_UP_REQUIRED';
/** Codes answered for a wrong or refused step-up code: shown in the code dialog, which stays open. */
const CODE_ERRORS = ['INVALID_TOTP_CODE', 'TOTP_LOCKED'];

type Attempt<T> = (stepUpCode?: string) => Promise<MutationResult<T>>;

export interface StepUpHooks {
  /** Runs as the code dialog opens: close the form's own dialog (one dialog at a time). */
  prompt?: () => void;
  /** Clears the mutation's error, so STEP_UP_REQUIRED and wrong codes never show on the page. */
  clear?: () => void;
}

export interface StepUp {
  /** True while the code dialog should show. */
  open: Readonly<Ref<boolean>>;
  loading: Readonly<Ref<boolean>>;
  /** The server's message for a wrong code, shown under the code field. */
  error: Readonly<Ref<string>>;
  /**
   * Run `attempt` without a code. When the server answers STEP_UP_REQUIRED the code dialog opens,
   * and the returned promise settles when a code succeeds (its result), another error ends it
   * (that result), or the person cancels (null).
   */
  guard<T>(attempt: Attempt<T>, hooks?: StepUpHooks): Promise<MutationResult<T> | null>;
  submit(code: string): Promise<void>;
  cancel(): void;
}

/**
 * Step-up for one page: the code dialog state plus `guard`. The first try carries no code, so a
 * write that needs none (a non-admin target) never asks; a code is spent only when required.
 */
export function useStepUp(): StepUp {
  const open = ref(false);
  const loading = ref(false);
  const error = ref<string>('');
  const pending = shallowRef<{
    attempt: Attempt<unknown>;
    clear?: () => void;
    settle: (result: MutationResult<unknown> | null) => void;
  } | null>(null);

  function finish(result: MutationResult<unknown> | null) {
    const current = pending.value;
    pending.value = null;
    open.value = false;
    error.value = '';
    current?.settle(result);
  }

  async function guard<T>(attempt: Attempt<T>, hooks: StepUpHooks = {}) {
    const first = await attempt();
    if (first.ok || first.error.code !== STEP_UP_REQUIRED) return first;
    hooks.clear?.();
    hooks.prompt?.();
    return new Promise<MutationResult<T> | null>((resolve) => {
      pending.value = {
        attempt: attempt as Attempt<unknown>,
        clear: hooks.clear,
        settle: resolve as (result: MutationResult<unknown> | null) => void,
      };
      error.value = '';
      open.value = true;
    });
  }

  async function submit(code: string) {
    const current = pending.value;
    if (!current || loading.value) return;
    loading.value = true;
    try {
      const result = await current.attempt(code);
      if (!result.ok && CODE_ERRORS.includes(result.error.code)) {
        current.clear?.();
        error.value = result.error.message;
        return;
      }
      finish(result);
    } finally {
      loading.value = false;
    }
  }

  return { open, loading, error, guard, submit, cancel: () => finish(null) };
}
