import type { NavEntry } from '@/lib/registry/types';

export const auditNav: NavEntry[] = [
  { to: '/admin/audit', label: 'Audit', perm: 'audit:read', section: 'admin' },
];
