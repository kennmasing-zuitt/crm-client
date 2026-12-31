import type { RouteRecordRaw } from 'vue-router';

export const analyticsRoutes: RouteRecordRaw[] = [
  {
    path: '/forecast',
    component: () => import('./pages/ForecastPage.vue'),
    meta: { layout: 'app', perm: 'forecast:read', title: 'Forecast' },
  },
  {
    path: '/reports',
    component: () => import('./pages/ReportsPage.vue'),
    meta: { layout: 'app', perm: 'analytics:read', title: 'Reports' },
  },
  // The page was "Trends" before DECISIONS 20: old links land on Reports with their filters.
  { path: '/trends', redirect: (to) => ({ path: '/reports', query: to.query }) },
];
