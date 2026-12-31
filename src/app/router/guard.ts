import type { RouteLocationNormalized, RouteLocationRaw, Router } from 'vue-router';

import type { PermissionKey } from '@/lib/authz/table';
import { roleHolds } from '@/lib/authz/table';
import { loadSession, safeNext, stepPath, type AuthState } from '@/mods/auth/public';
import { homeFor } from '@/mods/roles/public';

/** What the decision needs from the target route; a plain object in tests. */
export interface Target {
  path: string;
  fullPath: string;
  query: Record<string, unknown>;
  meta: { public?: boolean; stage?: string; home?: boolean; layout?: 'auth' | 'app' };
  /** `meta.perm` of every matched record (parent layouts included). */
  perms: PermissionKey[];
}

/**
 * The whole redirect rule, pure:
 * - a sign-in step is open only at exactly its stage; a signed-in user leaves it for home;
 * - `meta.public` passes;
 * - anything else needs stage FULL, else the step the session is on (keeping a return path);
 * - "/" goes to the role's home; a key the role does not hold (permission table) goes to
 *   /no-access.
 * Returns true to continue, or where to go instead.
 */
export function decide(to: Target, session: AuthState): true | RouteLocationRaw {
  const me = session.stage === 'FULL' ? session.me : null;
  const stage = me ? 'FULL' : (session.stage ?? 'SIGNED_OUT');

  if (to.meta.stage !== undefined) {
    if (me) return safeNext(to.query.next) ?? homeFor(me);
    if (stage === to.meta.stage) return true;
    const next = safeNext(to.query.next);
    return { path: stepPath(session.stage), query: next ? { next } : undefined };
  }
  if (to.meta.public) return true;
  if (!me) {
    const next = safeNext(to.fullPath);
    return { path: stepPath(session.stage), query: next ? { next } : undefined };
  }
  if (to.meta.home) return homeFor(me);
  if (!to.perms.every((key) => roleHolds(me.roleKey, key))) return '/no-access';
  return true;
}

export function toTarget(
  to: Pick<RouteLocationNormalized, 'path' | 'fullPath' | 'query' | 'meta' | 'matched'>,
): Target {
  const perms = to.matched.flatMap((record) => (record.meta.perm ? [record.meta.perm] : []));
  return { path: to.path, fullPath: to.fullPath, query: to.query, meta: to.meta, perms };
}

export function installGuard(router: Router): void {
  router.beforeEach(async (to) => {
    // The session is read once; if the server cannot be reached the user is treated as signed
    // out and the sign-in form reports the failure on submit.
    const session = await loadSession().catch((): AuthState => ({ stage: null, me: null }));
    return decide(toTarget(to), session);
  });
}
