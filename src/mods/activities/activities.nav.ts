import type { NavEntry } from '@/lib/registry/types';

import { countDueTasks } from './activities.api';

export const activitiesNav: NavEntry[] = [
  {
    to: '/today',
    label: 'My day',
    perm: 'activities:read',
    section: 'work',
    count: () => countDueTasks(),
  },
  { to: '/tasks', label: 'Tasks', perm: 'activities:read', section: 'work' },
];
