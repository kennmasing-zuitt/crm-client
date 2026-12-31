import type { RouteRecordRaw } from 'vue-router';

import { HOME_PAGES } from './homePages';

// The roles module serves can(), labels, the home route and the role home pages.
export const rolesRoutes: RouteRecordRaw[] = HOME_PAGES.map(({ to, title }) => ({
  path: to,
  component: () => import('./pages/HomePage.vue'),
  props: { title },
  meta: { layout: 'app', ownHome: true },
}));
