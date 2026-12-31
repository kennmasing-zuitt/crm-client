import type { RouteRecordRaw } from 'vue-router';

export const activitiesRoutes: RouteRecordRaw[] = [
  {
    path: '/today',
    component: () => import('./pages/TodayPage.vue'),
    meta: { layout: 'app', perm: 'activities:read', title: 'My day' },
  },
  {
    path: '/tasks',
    component: () => import('./pages/TasksPage.vue'),
    meta: { layout: 'app', perm: 'activities:read', title: 'Tasks' },
  },
];
