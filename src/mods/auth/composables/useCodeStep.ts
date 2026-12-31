import { computed, ref } from 'vue';

import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';

import type { AuthState } from '../session';

import { useStepAdvance } from './useStepAdvance';

const LENGTH = 6;

/** A 6-digit authenticator code submitted to `send` (verifyTotp or confirmTotpEnrolment). */
export function useCodeStep(send: (code: string) => Promise<AuthState>) {
  const code = ref('');
  const { go, recover } = useStepAdvance();
  const { run, loading, error, fieldErrors } = useMutation(send);
  const complete = computed(() => code.value.length === LENGTH);
  // Every failure of this step is about the code, so it is shown on the code field.
  const codeError = computed(() => fieldErrors.value.code ?? formMessage(error.value));

  async function submit() {
    if (!complete.value || loading.value) return;
    const result = await run(code.value);
    if (result.ok) return go(result.data);
    // A code is single use: start the next attempt from empty.
    code.value = '';
    await recover(result.error);
  }
  return { code, complete, codeError, loading, submit };
}
