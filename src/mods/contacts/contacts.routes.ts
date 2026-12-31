import type { RouteRecordRaw } from 'vue-router';

export const contactsRoutes: RouteRecordRaw[] = [
  {
    path: '/contacts',
    component: () => import('./pages/ContactsPage.vue'),
    meta: { layout: 'app', perm: 'contacts:read', title: 'Contacts' },
  },
  {
    path: '/contacts/:id',
    component: () => import('./pages/ContactPage.vue'),
    props: true,
    meta: { layout: 'app', perm: 'contacts:read', title: 'Contact' },
  },
];
