import type { RouteRecordRaw } from 'vue-router';

export const dealsRoutes: RouteRecordRaw[] = [
  {
    path: '/pipeline',
    component: () => import('./pages/PipelinePage.vue'),
    meta: { layout: 'app', perm: 'deals:read', title: 'Pipeline' },
  },
  {
    path: '/deals/:id',
    component: () => import('./pages/DealPage.vue'),
    props: true,
    meta: { layout: 'app', perm: 'deals:read', title: 'Deal' },
  },
];
