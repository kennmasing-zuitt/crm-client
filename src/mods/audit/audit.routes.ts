import type { RouteRecordRaw } from 'vue-router';

export const auditRoutes: RouteRecordRaw[] = [
  {
    path: '/admin/audit',
    component: () => import('./pages/AuditPage.vue'),
    meta: { layout: 'app', perm: 'audit:read-security' },
  },
  {
    path: '/account/activity',
    component: () => import('./pages/ActivityPage.vue'),
    meta: { layout: 'app' },
  },
];
