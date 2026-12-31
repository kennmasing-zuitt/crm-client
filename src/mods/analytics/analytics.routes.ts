import type { RouteRecordRaw } from 'vue-router';

export const analyticsRoutes: RouteRecordRaw[] = [
  {
    path: '/forecast',
    component: () => import('./pages/ForecastPage.vue'),
    meta: { layout: 'app', perm: 'forecast:read', title: 'Forecast' },
  },
  {
    path: '/trends',
    component: () => import('./pages/TrendsPage.vue'),
    meta: { layout: 'app', perm: 'analytics:read', title: 'Trends' },
  },
];
