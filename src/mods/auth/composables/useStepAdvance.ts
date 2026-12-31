import { useRoute, useRouter } from 'vue-router';

import type { GraphqlError } from '@/lib/errors/graphqlError';
import { homeFor } from '@/mods/roles/public';

import { loadSession, setSession, signOutSession, type AuthState } from '../session';
import { safeNext, stepPath } from '../steps';

// Codes that mean "this step no longer matches the session" (expired after 10 min, or moved on
// in another tab): ask the server where the session is and go there.
const STALE = new Set(['WRONG_STAGE', 'UNAUTHENTICATED']);

/** Shared by the four sign-in steps: store the returned AuthState and move to what it asks for. */
export function useStepAdvance() {
  const router = useRouter();
  const route = useRoute();

  function go(next: AuthState) {
    const state = setSession(next);
    const query = route.query.next ? { next: route.query.next } : undefined;
    if (state.stage === 'FULL' && state.me) {
      return router.replace(safeNext(route.query.next) ?? homeFor(state.me));
    }
    return router.replace({ path: stepPath(state.stage), query });
  }

  /** True when the failure was a stale step and the user has been moved. */
  async function recover(error: GraphqlError): Promise<boolean> {
    if (!STALE.has(error.code)) return false;
    await go(await loadSession(true));
    return true;
  }

  async function startOver() {
    await signOutSession().catch(() => undefined);
    await router.replace('/sign-in');
  }

  return { go, recover, startOver };
}
