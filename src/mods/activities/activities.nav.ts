import { CalendarCheck, ListChecks } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const activitiesNav: NavEntry[] = [
  { to: '/today', label: 'My day', icon: CalendarCheck, perm: 'activities:read', section: 'work' },
  { to: '/tasks', label: 'Tasks', icon: ListChecks, perm: 'activities:read', section: 'work' },
];
