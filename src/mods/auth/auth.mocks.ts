import { GraphQLError } from 'graphql';

import { keysOf, roleDef, scopeOf } from '@/lib/authz/table';
import type { ModuleMocks } from '@/lib/registry/mocks';
import { mockPersonName, mockUserId, type MockLocal } from '@/lib/registry/mockPeople';
import { demoRoleFor } from '@/mods/roles/public';

// Mock-mode answers for the sign-in steps (VITE_API=mock, development only). A demo email
// (plan C section 7) with any password, then any 6-digit code, signs in as that email's role, so
// every role's shell can be walked without a server. Kept for the tab in sessionStorage.
const KEY = 'crm-mock-session';
const SCOPES = { A: 'ALL', T: 'TEAM', O: 'OWN' } as const;
type Stage = 'TOTP_CHALLENGE' | 'FULL';
interface MockSession {
  email: string;
  stage: Stage;
}

const read = (): MockSession | null => {
  const raw = sessionStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as MockSession) : null;
};
const write = (session: MockSession | null) =>
  session ? sessionStorage.setItem(KEY, JSON.stringify(session)) : sessionStorage.removeItem(KEY);
const refuse = (code: string, message: string) =>
  new GraphQLError(message, { extensions: { code } });

function state() {
  const session = read();
  const roleKey = session ? demoRoleFor(session.email) : null;
  if (!session || !roleKey) return { stage: null, me: null };
  if (session.stage !== 'FULL') return { stage: session.stage, me: null };
  // demoRoleFor() accepted the address, so its local part is one of the demo accounts.
  const local = session.email.trim().toLowerCase().split('@')[0] as MockLocal;
  const me = {
    id: mockUserId(local),
    email: session.email,
    name: mockPersonName(local),
    roleKey,
    roleLabel: roleDef(roleKey).label,
    team: roleDef(roleKey).hasTeam ? 'NCR' : null,
    home: roleDef(roleKey).home,
    permissions: keysOf(roleKey),
    scopes: keysOf(roleKey).map((key) => ({ key, scope: SCOPES[scopeOf(roleKey, key) ?? 'A'] })),
    lastSignInAt: null,
  };
  return { stage: 'FULL' as const, me };
}

export const authMocks: ModuleMocks = {
  Query: {
    authState: () => state(),
    me: () => {
      const { me } = state();
      if (!me) throw refuse('UNAUTHENTICATED', 'Sign in to continue.');
      return me;
    },
  },
  Mutation: {
    signIn: ({ input }) => {
      const { email } = input as { email: string };
      if (!demoRoleFor(email))
        throw refuse('INVALID_CREDENTIALS', 'Email or password is incorrect.');
      write({ email: email.trim().toLowerCase(), stage: 'TOTP_CHALLENGE' });
      return state();
    },
    verifyTotp: ({ code }) => {
      const session = read();
      if (!session) throw refuse('WRONG_STAGE', 'Sign in again.');
      if (!/^\d{6}$/.test(String(code)))
        throw refuse('INVALID_TOTP_CODE', 'Code does not match. Try the current code.');
      write({ ...session, stage: 'FULL' });
      return state();
    },
    signOut: () => {
      write(null);
      return true;
    },
  },
};
