import type { Router } from 'vue-router';

import { onSessionSignal } from '@/lib/errors/sessionSignals';
import { clearNavCounts } from '@/lib/registry/navCounts';
import { clearSession, safeNext } from '@/mods/auth/public';

/**
 * gql() reports a lost session once; this decides where the user goes: forget the session and
 * return to sign-in, keeping the page as return path.
 */
export function installSessionSignals(router: Router): void {
  onSessionSignal(() => {
    const route = router.currentRoute.value;
    // The sign-in steps recover on their own (useStepAdvance).
    if (route.meta.stage !== undefined) return;
    clearSession();
    clearNavCounts();
    const next = safeNext(route.fullPath);
    void router.replace({ path: '/sign-in', query: next ? { next } : undefined });
  });
}
