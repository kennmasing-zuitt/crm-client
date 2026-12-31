import type { NavEntry } from '@/lib/registry/types';

export const mailNav: NavEntry[] = [
  { to: '/outbox', label: 'Outbox', perm: 'outbox:read', section: 'marketing' },
];
