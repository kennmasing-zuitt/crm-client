import type { NavEntry } from '@/lib/registry/types';

export const analyticsNav: NavEntry[] = [
  { to: '/forecast', label: 'Forecast', perm: 'forecast:read', section: 'insights' },
  { to: '/reports', label: 'Reports', perm: 'analytics:read', section: 'insights' },
];
