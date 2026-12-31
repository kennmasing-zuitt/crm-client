import type { RouteRecordRaw } from 'vue-router';

export const auditRoutes: RouteRecordRaw[] = [
  {
    path: '/admin/audit',
    component: () => import('./pages/AuditPage.vue'),
    meta: { layout: 'app', perm: 'audit:read', title: 'Audit' },
  },
  {
    // Your own sign-in and account events: any signed-in person (from the account menu).
    path: '/account/activity',
    component: () => import('./pages/ActivityPage.vue'),
    meta: { layout: 'app', title: 'Sign-in activity' },
  },
];
