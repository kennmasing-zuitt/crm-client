import type { RouteRecordRaw } from 'vue-router';

export const ticketsRoutes: RouteRecordRaw[] = [
  {
    path: '/tickets',
    component: () => import('./pages/TicketsPage.vue'),
    meta: { layout: 'app', perm: 'tickets:read', title: 'Tickets' },
  },
  {
    path: '/tickets/:id',
    component: () => import('./pages/TicketPage.vue'),
    props: true,
    meta: { layout: 'app', perm: 'tickets:read', title: 'Ticket' },
  },
  {
    path: '/admin/routing',
    component: () => import('./pages/RoutingPage.vue'),
    meta: { layout: 'app', perm: 'tickets:configure', title: 'Routing' },
  },
  {
    path: '/csat/:token',
    component: () => import('./pages/CsatPage.vue'),
    props: true,
    meta: { public: true, layout: 'auth', title: 'Rate your support' },
  },
];
