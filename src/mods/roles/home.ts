import type { RoleKey } from '@/lib/authz/table';

/** The pages a role can land on after sign-in (plan C section 4). */
export type HomePath = '/admin/accounts' | '/segments' | '/today';

// Typed per role: a new role cannot compile without a home (LESSONS rule 5). roles.test.ts checks
// it equals each role's `home` in contract/permissions.json, and nav.test.ts that every role may
// open its own home.
const HOME: Record<RoleKey, HomePath> = {
  SUPER_ADMIN: '/admin/accounts',
  REGULAR_ADMIN: '/admin/accounts',
  SUPPORT_ADMIN: '/admin/accounts',
  SALES_MANAGER: '/today',
  SALES_REP: '/today',
  MARKETING: '/segments',
  SUPPORT_AGENT: '/today',
  VIEWER: '/today',
};

export function homeFor(me: { roleKey: RoleKey }): HomePath {
  return HOME[me.roleKey];
}
