import type { RouteRecordRaw } from 'vue-router';

export const mailRoutes: RouteRecordRaw[] = [
  {
    path: '/outbox',
    component: () => import('./pages/OutboxPage.vue'),
    meta: { layout: 'app', perm: 'outbox:read', title: 'Outbox' },
  },
];
