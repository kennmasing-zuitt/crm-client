import type { NavEntry } from '@/lib/registry/types';

export const activitiesNav: NavEntry[] = [
  { to: '/today', label: 'My day', perm: 'activities:read', section: 'work' },
  { to: '/tasks', label: 'Tasks', perm: 'activities:read', section: 'work' },
];
