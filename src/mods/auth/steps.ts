import type { AuthState } from './session';

type Stage = AuthState['stage'];

/** The sign-in step a session stage belongs on. FULL has no step: it goes to the role's home. */
export function stepPath(stage: Stage | undefined): string {
  switch (stage) {
    case 'PASSWORD_CHANGE':
      return '/sign-in/new-password';
    case 'TOTP_ENROLMENT':
      return '/sign-in/enrol';
    case 'TOTP_CHALLENGE':
      return '/sign-in/code';
    default:
      return '/sign-in';
  }
}

const SIGNED_OUT_PATHS = ['/sign-in', '/no-access'];

/** A return path is honoured only when it is a local, non-sign-in path. */
export function safeNext(next: unknown): string | null {
  if (typeof next !== 'string') return null;
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null;
  if (next === '/' || SIGNED_OUT_PATHS.some((path) => next.startsWith(path))) return null;
  return next;
}
