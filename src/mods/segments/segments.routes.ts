import type { RouteRecordRaw } from 'vue-router';

export const segmentsRoutes: RouteRecordRaw[] = [
  {
    path: '/segments',
    component: () => import('./pages/SegmentsPage.vue'),
    meta: { layout: 'app', perm: 'segments:read', title: 'Segments' },
  },
  {
    path: '/segments/new',
    component: () => import('./pages/SegmentPage.vue'),
    meta: { layout: 'app', perm: 'segments:write', title: 'New segment' },
  },
  {
    path: '/segments/:id',
    component: () => import('./pages/SegmentPage.vue'),
    props: true,
    meta: { layout: 'app', perm: 'segments:read', title: 'Segment' },
  },
];
