import type { RouteRecordRaw } from 'vue-router';

import { auditRoutes } from '@/mods/audit/audit.routes';
import { authRoutes } from '@/mods/auth/auth.routes';
import { rolesRoutes } from '@/mods/roles/roles.routes';
import { usersRoutes } from '@/mods/users/users.routes';

const Blank = { render: () => null };

// Every module is listed by hand: import.meta.glob would hide these from the boundary check.
export const routes: RouteRecordRaw[] = [
  { path: '/', component: Blank, meta: { home: true } },
  ...authRoutes,
  ...rolesRoutes,
  ...usersRoutes,
  ...auditRoutes,
  {
    path: '/:rest(.*)*',
    component: () => import('../pages/NotFoundPage.vue'),
    meta: { public: true },
  },
];
