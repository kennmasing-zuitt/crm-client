import type { RouteRecordRaw } from 'vue-router';

export const campaignsRoutes: RouteRecordRaw[] = [
  {
    path: '/campaigns',
    component: () => import('./pages/CampaignsPage.vue'),
    meta: { layout: 'app', perm: 'campaigns:read', title: 'Campaigns' },
  },
  {
    path: '/campaigns/new',
    component: () => import('./pages/CampaignPage.vue'),
    meta: { layout: 'app', perm: 'campaigns:write', title: 'New campaign' },
  },
  {
    path: '/campaigns/:id',
    component: () => import('./pages/CampaignPage.vue'),
    props: true,
    meta: { layout: 'app', perm: 'campaigns:read', title: 'Campaign' },
  },
];
