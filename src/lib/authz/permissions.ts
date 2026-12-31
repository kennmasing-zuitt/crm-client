// Permission keys. The server sends the caller's keys in `me.permissions`; pages, routes and nav
// name a key from this list, never a role.
export const PERMISSION_KEYS = [
  'users:read',
  'users:manage',
  'users:manage-admins',
  'users:reset-totp',
  'users:unlock',
  'audit:read',
  'audit:read-security',
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];
