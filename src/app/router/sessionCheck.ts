import { useToast } from '@/components/ui';
import { toGraphqlError } from '@/lib/errors/graphqlError';
import { isSessionSignal } from '@/lib/errors/sessionSignals';
import { clearSession, loadSession, type AuthState } from '@/mods/auth/public';

const SIGNED_OUT: AuthState = { stage: null, me: null };
const FIRST_WAIT_MS = 1000;
const MAX_WAIT_MS = 30_000;

/** How long to wait before try `attempt` + 1: the server's Retry-After, else 1 s doubling to 30 s. */
export function backoffMs(attempt: number, retryAfterSeconds: number | null): number {
  if (retryAfterSeconds !== null && retryAfterSeconds > 0) {
    return Math.min(retryAfterSeconds * 1000, MAX_WAIT_MS);
  }
  return Math.min(FIRST_WAIT_MS * 2 ** attempt, MAX_WAIT_MS);
}

export interface SessionCheckDeps {
  load: () => Promise<AuthState>;
  /** Shows the failure; replaces the previous one. */
  notify: (text: string) => void;
  /** An auth failure: forget the session here, so later navigations do not ask again. */
  forget: () => void;
  /** The check answered (or the session is gone): remove the failure toast. */
  settle: () => void;
  sleep: (ms: number) => Promise<void>;
}

/**
 * Reads the session for the guard. Only an auth failure (UNAUTHENTICATED, SESSION_EXPIRED) counts
 * as signed out. Anything else (rate limit, network, 5xx) says nothing about the session: the
 * person keeps it, sees the real message, and the read is tried again with backoff.
 */
export async function checkSession(deps: SessionCheckDeps): Promise<AuthState> {
  for (let attempt = 0; ; attempt++) {
    try {
      const session = await deps.load();
      deps.settle();
      return session;
    } catch (thrown) {
      const error = toGraphqlError(thrown);
      if (isSessionSignal(error.code)) {
        deps.forget();
        deps.settle();
        return SIGNED_OUT;
      }
      const wait = backoffMs(attempt, error.retryAfterSeconds);
      deps.notify(`${error.message} Retrying in ${Math.ceil(wait / 1000)} s.`);
      await deps.sleep(wait);
    }
  }
}

/** The app's deps: one toast at a time; navigations that overlap share one check. */
export function sessionChecker(): () => Promise<AuthState> {
  const toast = useToast();
  let shown: number | null = null;
  let running: Promise<AuthState> | undefined;
  const settle = () => {
    if (shown !== null) toast.dismiss(shown);
    shown = null;
  };
  const deps: SessionCheckDeps = {
    load: () => loadSession(),
    forget: clearSession,
    notify: (text) => {
      settle();
      shown = toast.push({ tone: 'error', text });
    },
    settle,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  };
  return () => (running ??= checkSession(deps).finally(() => (running = undefined)));
}
