import type { RouteRecordRaw } from 'vue-router';

export const companiesRoutes: RouteRecordRaw[] = [
  {
    path: '/companies',
    component: () => import('./pages/CompaniesPage.vue'),
    meta: { layout: 'app', perm: 'companies:read', title: 'Companies' },
  },
  {
    path: '/companies/:id',
    component: () => import('./pages/CompanyPage.vue'),
    props: true,
    meta: { layout: 'app', perm: 'companies:read', title: 'Company' },
  },
];
