import type { RouteRecordRaw } from 'vue-router';

export const usersRoutes: RouteRecordRaw[] = [
  {
    path: '/admin/accounts',
    component: () => import('./pages/AccountsPage.vue'),
    meta: { layout: 'app', perm: 'users:read', title: 'Accounts' },
  },
  {
    path: '/admin/accounts/new',
    component: () => import('./pages/AccountNewPage.vue'),
    meta: { layout: 'app', perm: 'users:manage', title: 'New account' },
  },
  {
    path: '/admin/accounts/:id',
    component: () => import('./pages/AccountDetailPage.vue'),
    props: true,
    meta: { layout: 'app', perm: 'users:read', title: 'Account' },
  },
];
