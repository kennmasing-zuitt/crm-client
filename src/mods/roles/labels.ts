import type { RoleKey, RoleKind } from '@/generated/gql/graphql';
import type { PermissionKey } from '@/lib/authz/permissions';

interface RoleText {
  label: string;
  kind: RoleKind;
}

// Same eight rows as the server's role map (BRIEF "Auth and access"). Roles are fixed in code.
export const ROLES: Record<RoleKey, RoleText> = {
  SUPER_ADMIN: { label: 'Super Admin', kind: 'ADMIN' },
  REGULAR_ADMIN: { label: 'Regular Admin', kind: 'ADMIN' },
  SUPPORT_ADMIN: { label: 'Support Admin', kind: 'ADMIN' },
  SALES_MANAGER: { label: 'Sales Manager', kind: 'USER' },
  SALES_REP: { label: 'Sales Rep', kind: 'USER' },
  MARKETING: { label: 'Marketing', kind: 'USER' },
  SUPPORT_AGENT: { label: 'Support Agent', kind: 'USER' },
  VIEWER: { label: 'Viewer', kind: 'USER' },
};

export const ROLE_KEYS = Object.keys(ROLES) as RoleKey[];

export const roleLabel = (key: RoleKey): string => ROLES[key].label;
export const roleKind = (key: RoleKey): RoleKind => ROLES[key].kind;

/** { value, label }[] for LSelect, in the order above. */
export const roleOptions = (keys: readonly RoleKey[] = ROLE_KEYS) =>
  keys.map((key) => ({ value: key, label: ROLES[key].label }));

/**
 * The key that lets an admin create or change an account of this role. Mirrors the server
 * (rolesPort.canManage): a Super Admin account is protected, every other needs users:manage.
 */
export const manageKeyFor = (key: RoleKey): PermissionKey =>
  key === 'SUPER_ADMIN' ? 'users:manage-super-admins' : 'users:manage';

/** Unlock and authenticator reset on a Super Admin account also need users:manage-super-admins. */
export const assistNeedsSuperKey = (key: RoleKey): boolean => key === 'SUPER_ADMIN';
