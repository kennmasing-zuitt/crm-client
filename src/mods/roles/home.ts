import type { RoleKey } from '@/generated/gql/graphql';

// The first page each role lands on after sign-in. Admins land on Accounts; every other role
// on its own work page (a placeholder until the module behind it ships).
const HOME: Record<RoleKey, string> = {
  SUPER_ADMIN: '/admin/accounts',
  REGULAR_ADMIN: '/admin/accounts',
  SUPPORT_ADMIN: '/admin/accounts',
  SALES_MANAGER: '/pipeline',
  SALES_REP: '/pipeline',
  MARKETING: '/campaigns',
  SUPPORT_AGENT: '/tickets',
  VIEWER: '/overview',
};

export function homeFor(me: { roleKey: RoleKey }): string {
  return HOME[me.roleKey];
}
