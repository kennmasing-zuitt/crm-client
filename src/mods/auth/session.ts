import { computed, ref, shallowRef } from 'vue';

import type { AuthStateFieldsFragment } from '@/generated/gql/graphql';

import { fetchAuthState, signOut as signOutCall } from './auth.api';

/** `stage` null = signed out. `me` is set only at stage FULL. */
export type AuthState = AuthStateFieldsFragment;
export type Me = NonNullable<AuthState['me']>;

const SIGNED_OUT: AuthState = { stage: null, me: null };

// The only cross-page state in the client. No store library.
const state = shallowRef<AuthState>(SIGNED_OUT);
const loaded = ref(false);
/** The email typed at step 1, shown on the code step. Memory only; gone after a reload. */
const signInEmail = ref('');
let loading: Promise<AuthState> | undefined;

/** Reads the session from the server once; `force` reads it again (after a lost session). */
export function loadSession(force = false): Promise<AuthState> {
  if (loaded.value && !force) return Promise.resolve(state.value);
  loading ??= fetchAuthState()
    .then((next) => setSession(next))
    .finally(() => (loading = undefined));
  return loading;
}

/** Every sign-in step returns the new AuthState; store it instead of asking again. */
export function setSession(next: AuthState): AuthState {
  state.value = next.stage === 'FULL' && !next.me ? SIGNED_OUT : next;
  loaded.value = true;
  if (state.value.stage === null || state.value.stage === 'FULL') signInEmail.value = '';
  return state.value;
}

export function clearSession(): void {
  setSession(SIGNED_OUT);
}

/** Ends this session on the server and forgets it here. */
export async function signOutSession(): Promise<void> {
  try {
    await signOutCall();
  } finally {
    clearSession();
  }
}

export function rememberSignInEmail(email: string): void {
  signInEmail.value = email;
}

/** Non-reactive read for the router guard. */
export const currentSession = (): AuthState => state.value;

export function useSession() {
  return {
    state: computed(() => state.value),
    stage: computed(() => state.value.stage ?? null),
    me: computed(() => state.value.me ?? null),
    signInEmail: computed(() => signInEmail.value),
  };
}
