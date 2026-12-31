import type { AuditCategory, AuditOutcome } from '@/generated/gql/graphql';

type Tone = 'neutral' | 'blue' | 'green' | 'red' | 'amber' | 'outline';

export const CATEGORY_LABEL: Record<AuditCategory, string> = {
  AUTH: 'Sign-in',
  ACCOUNT: 'Account',
};
/** The categories a caller without audit:read may filter by (the server enforces the same). */
export const SECURITY_CATEGORIES: AuditCategory[] = ['AUTH', 'ACCOUNT'];
export const ALL_CATEGORIES = Object.keys(CATEGORY_LABEL) as AuditCategory[];

export const OUTCOME_LABEL: Record<AuditOutcome, string> = {
  SUCCESS: 'Success',
  DENIED: 'Denied',
  FAILURE: 'Failed',
};
export const OUTCOME_TONE: Record<AuditOutcome, Tone> = {
  SUCCESS: 'green',
  DENIED: 'red',
  FAILURE: 'amber',
};

const ACTION_LABEL: Record<string, string> = {
  'auth.sign-in': 'Sign-in',
  'auth.sign-out': 'Sign-out',
  'auth.sign-out-everywhere': 'Sign-out everywhere',
  'auth.password-change': 'Password change',
  'auth.totp-enrol': 'Authenticator set up',
  'users.view': 'Account opened',
  'users.create': 'Account created',
  'users.update': 'Account edited',
  'users.set-status': 'Account status changed',
  'users.temp-password': 'Temporary password issued',
  'users.unlock': 'Account unlocked',
  'users.reset-totp': 'Authenticator reset',
};

/** The sentence for an action; an action this client does not know shows as recorded. */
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
