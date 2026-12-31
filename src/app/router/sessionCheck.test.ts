import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter, type RouteRecordRaw } from 'vue-router';

import { BAD_RESPONSE, GraphqlError, NETWORK_ERROR } from '@/lib/errors/graphqlError';
import type { AuthState } from '@/mods/auth/public';

import { backoffMs, checkSession, type SessionCheckDeps } from './sessionCheck';

const FULL: AuthState = {
  stage: 'FULL',
  me: {
    id: 'u1',
    email: 'rep@crm.local',
    name: { given: 'Ana', middle: null, family: 'Reyes', suffix: null, display: 'Ana Reyes' },
    roleKey: 'SALES_REP',
    roleLabel: 'Sales Rep',
    permissions: [],
    lastSignInAt: null,
  },
};
const SIGNED_OUT: AuthState = { stage: null, me: null };
const fail = (code: string, message: string, retryAfterSeconds?: number) =>
  new GraphqlError([{ message, extensions: { code, retryAfterSeconds } }]);

/** Fake deps: `load` answers from the list in order; every notify/settle/sleep is recorded. */
function harness(...answers: (AuthState | Error)[]) {
  const seen: string[] = [];
  const deps: SessionCheckDeps = {
    load: vi.fn(async () => {
      const next = answers.shift();
      if (!next) throw new Error('load called too often');
      if (next instanceof Error) throw next;
      return next;
    }),
    forget: () => seen.push('forget'),
    notify: (text) => seen.push(`toast: ${text}`),
    settle: () => seen.push('settle'),
    sleep: async (ms) => void seen.push(`sleep ${ms}`),
  };
  return { deps, seen };
}

describe('checkSession: which failures mean signed out', () => {
  it('a session read that answers is returned as is, with no toast', async () => {
    const { deps, seen } = harness(FULL);
    expect(await checkSession(deps)).toEqual(FULL);
    expect(seen).toEqual(['settle']);
  });

  it.each(['UNAUTHENTICATED', 'SESSION_EXPIRED'])(
    '%s is an auth failure: signed out at once, no toast, no retry',
    async (code) => {
      const { deps, seen } = harness(fail(code, 'Sign in again.'));
      expect(await checkSession(deps)).toEqual(SIGNED_OUT);
      expect(deps.load).toHaveBeenCalledTimes(1);
      expect(seen).toEqual(['forget', 'settle']);
    },
  );

  it("RATE_LIMITED keeps the session: the server's message, its Retry-After, then the session", async () => {
    const { deps, seen } = harness(
      fail('RATE_LIMITED', 'Too many requests. Try again later.', 7),
      FULL,
    );
    expect(await checkSession(deps)).toEqual(FULL);
    expect(seen).toEqual([
      'toast: Too many requests. Try again later. Retrying in 7 s.',
      'sleep 7000',
      'settle',
    ]);
  });

  it('NETWORK_ERROR retries with a doubling wait until the server answers', async () => {
    const down = () => GraphqlError.local(NETWORK_ERROR, 'Cannot reach the server.');
    const { deps, seen } = harness(down(), down(), down(), FULL);
    expect(await checkSession(deps)).toEqual(FULL);
    expect(seen).toEqual([
      'toast: Cannot reach the server. Retrying in 1 s.',
      'sleep 1000',
      'toast: Cannot reach the server. Retrying in 2 s.',
      'sleep 2000',
      'toast: Cannot reach the server. Retrying in 4 s.',
      'sleep 4000',
      'settle',
    ]);
  });

  it('a 5xx (non-JSON body or INTERNAL_ERROR) is retried, then an auth failure ends it', async () => {
    const { deps, seen } = harness(
      GraphqlError.local(BAD_RESPONSE, 'The server returned an error (HTTP 502).'),
      fail('INTERNAL_ERROR', 'Something went wrong on our side.'),
      fail('UNAUTHENTICATED', 'Sign in again.'),
    );
    expect(await checkSession(deps)).toEqual(SIGNED_OUT);
    expect(seen).toEqual([
      'toast: The server returned an error (HTTP 502). Retrying in 1 s.',
      'sleep 1000',
      'toast: Something went wrong on our side. Retrying in 2 s.',
      'sleep 2000',
      'forget',
      'settle',
    ]);
  });

  it('something thrown that is not a GraphqlError is retried with a plain message', async () => {
    const { deps, seen } = harness(new TypeError('x is undefined'), FULL);
    expect(await checkSession(deps)).toEqual(FULL);
    expect(seen[0]).toBe('toast: Something went wrong. Try again. Retrying in 1 s.');
  });

  it('backoff: 1 s doubling, capped at 30 s; Retry-After wins and is capped too', () => {
    expect([0, 1, 2, 3, 4, 5, 9].map((n) => backoffMs(n, null))).toEqual([
      1000, 2000, 4000, 8000, 16000, 30000, 30000,
    ]);
    expect(backoffMs(4, 3)).toBe(3000);
    expect(backoffMs(0, 0)).toBe(1000);
    expect(backoffMs(0, 600)).toBe(30000);
  });
});

describe('installGuard with a failing session read (real session store, stubbed fetch)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  const page = { render: () => null };
  const routes: RouteRecordRaw[] = [
    { path: '/sign-in', component: page, meta: { layout: 'auth', stage: 'SIGNED_OUT' } },
    { path: '/contacts', component: page, meta: { layout: 'app', perm: 'contacts:read' } },
  ];

  async function boot(...bodies: [unknown, number][]) {
    vi.useFakeTimers();
    const fetchMock = vi.fn();
    for (const [body, status] of bodies) fetchMock.mockResolvedValueOnce(reply(body, status));
    vi.stubGlobal('fetch', fetchMock);
    const { installGuard } = await import('./guard');
    const { useToast } = await import('@/components/ui');
    const router = createRouter({ history: createMemoryHistory(), routes });
    installGuard(router);
    return { router, fetchMock, toasts: useToast().toasts };
  }

  it('a rate-limited read keeps the person on the page they asked for', async () => {
    const limited = {
      errors: [
        {
          message: 'Too many requests. Try again later.',
          extensions: { code: 'RATE_LIMITED', retryAfterSeconds: 2 },
        },
      ],
    };
    const { router, fetchMock, toasts } = await boot(
      [limited, 429],
      [{ data: { authState: FULL } }, 200],
    );
    const nav = router.push('/contacts');
    await vi.advanceTimersByTimeAsync(0);
    expect(toasts.value.map((t) => [t.tone, t.text])).toEqual([
      ['error', 'Too many requests. Try again later. Retrying in 2 s.'],
    ]);
    await vi.advanceTimersByTimeAsync(2000);
    await nav;
    expect(router.currentRoute.value.path).toBe('/contacts');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(toasts.value).toEqual([]);
  });

  it('an UNAUTHENTICATED read sends the person to sign-in, keeping the page', async () => {
    const lost = {
      errors: [{ message: 'Sign in again.', extensions: { code: 'UNAUTHENTICATED' } }],
    };
    const { router, fetchMock, toasts } = await boot([lost, 200]);
    await router.push('/contacts');
    expect(router.currentRoute.value.fullPath).toBe('/sign-in?next=/contacts');
    // The redirect to sign-in does not read again: the session is known to be gone.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toasts.value).toEqual([]);
  });

  it('two navigations during an outage share one read and one toast', async () => {
    const { router, fetchMock, toasts } = await boot(
      [{ errors: [{ message: 'Server down.', extensions: { code: 'INTERNAL_ERROR' } }] }, 500],
      [{ data: { authState: FULL } }, 200],
    );
    const first = router.push('/contacts');
    await vi.advanceTimersByTimeAsync(0);
    const second = router.push('/contacts?view=mine');
    await vi.advanceTimersByTimeAsync(0);
    expect(toasts.value.map((t) => t.text)).toEqual(['Server down. Retrying in 1 s.']);
    await vi.advanceTimersByTimeAsync(1000);
    await Promise.all([first, second]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(router.currentRoute.value.fullPath).toBe('/contacts?view=mine');
    expect(toasts.value).toEqual([]);
  });
});
