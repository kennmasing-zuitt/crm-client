import type { AuditCategory, AuditOutcome, DenyReason } from '@/generated/gql/graphql';

type Tone = 'success' | 'waiting' | 'danger' | 'closed';

export const CATEGORY_LABEL: Record<AuditCategory, string> = {
  AUTH: 'Sign-in',
  ACCOUNT: 'Account',
  SECURITY: 'Security',
};
export const ALL_CATEGORIES = Object.keys(CATEGORY_LABEL) as AuditCategory[];

export const OUTCOME_LABEL: Record<AuditOutcome, string> = {
  SUCCESS: 'Success',
  DENIED: 'Denied',
  FAILURE: 'Failed',
};
export const OUTCOME_TONE: Record<AuditOutcome, Tone> = {
  SUCCESS: 'success',
  DENIED: 'danger',
  FAILURE: 'waiting',
};
export const REASON_LABEL: Record<DenyReason, string> = {
  PERMISSION: 'No permission',
  SCOPE: 'Outside scope',
  RANK: 'Rank',
};

// One label per action the server writes (crm-server src/mods/audit/tests/actions.test.ts).
export const ACTION_LABEL: Record<string, string> = {
  'auth.sign-in': 'Sign-in',
  'auth.sign-out': 'Sign-out',
  'auth.sign-out-everywhere': 'Sign-out everywhere',
  'auth.password-change': 'Password change',
  'auth.totp-enrol': 'Authenticator set up',
  'auth.totp': 'Authenticator code',
  'auth.lockout': 'Account locked',
  'security.denied-permission': 'Refused: no permission',
  'security.denied-scope': 'Refused: outside scope',
  'security.denied-rank': 'Refused: rank rule',
  'security.settings-update': 'Security settings changed',
  'users.view': 'Account opened',
  'users.create': 'Account created',
  'users.update': 'Account edited',
  'users.change-role': 'Role changed',
  'users.set-status': 'Account status changed',
  'users.temp-password': 'Temporary password issued',
  'users.unlock': 'Account unlocked',
  'users.reset-totp': 'Authenticator reset',
};

/** The label of an action; an action this client does not know shows as recorded. */
export const actionLabel = (action: string): string => ACTION_LABEL[action] ?? action;

const TARGET_LABEL: Record<string, string> = {
  USER: 'Account',
};

/** What the event was about: the recorded label, else the kind of record. */
export function targetText(event: {
  targetType?: string | null;
  targetLabel?: string | null;
}): string {
  const kind = event.targetType ? (TARGET_LABEL[event.targetType] ?? event.targetType) : '';
  const named = event.targetLabel ?? '';
  if (named && kind) return `${kind} · ${named}`;
  return named || kind;
}
