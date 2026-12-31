import type { PermissionKey } from '@/lib/authz/permissions';
import type { NavEntry } from '@/lib/routing/nav';
import { auditNav } from '@/mods/audit/audit.nav';
import { authNav } from '@/mods/auth/auth.nav';
import { rolesNav } from '@/mods/roles/roles.nav';
import { usersNav } from '@/mods/users/users.nav';

// Each module owns its own entries; this file only lines them up.
// Admins: Accounts, Audit (when they hold audit:read-security), Activity, Account.
// Every other role: its home page, Activity, Account.
const ORDER = [
  '/pipeline',
  '/campaigns',
  '/tickets',
  '/overview',
  '/admin/accounts',
  '/admin/audit',
  '/account/activity',
  '/account',
];
// An entry this list does not name yet goes last, in its module's order.
const rank = (entry: NavEntry) => (ORDER.indexOf(entry.to) + 1 || ORDER.length + 1) - 1;

const ALL: NavEntry[] = [...rolesNav, ...usersNav, ...auditNav, ...authNav].sort(
  (a, b) => rank(a) - rank(b),
);

/** The entries a user may see: `can` comes from useCan(), `home` from homeFor(me). */
export function navFor(can: (key: PermissionKey) => boolean, home: string): NavEntry[] {
  return ALL.filter(
    (entry) => (!entry.perm || can(entry.perm)) && (!entry.ownHome || entry.to === home),
  );
}
