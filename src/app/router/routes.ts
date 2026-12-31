import type { RouteRecordRaw } from 'vue-router';

import { activitiesRoutes } from '@/mods/activities/activities.routes';
import { aiRoutes } from '@/mods/ai/ai.routes';
import { analyticsRoutes } from '@/mods/analytics/analytics.routes';
import { auditRoutes } from '@/mods/audit/audit.routes';
import { authRoutes } from '@/mods/auth/auth.routes';
import { campaignsRoutes } from '@/mods/campaigns/campaigns.routes';
import { companiesRoutes } from '@/mods/companies/companies.routes';
import { contactsRoutes } from '@/mods/contacts/contacts.routes';
import { dealsRoutes } from '@/mods/deals/deals.routes';
import { mailRoutes } from '@/mods/mail/mail.routes';
import { rolesRoutes } from '@/mods/roles/roles.routes';
import { searchRoutes } from '@/mods/search/search.routes';
import { segmentsRoutes } from '@/mods/segments/segments.routes';
import { ticketsRoutes } from '@/mods/tickets/tickets.routes';
import { timelineRoutes } from '@/mods/timeline/timeline.routes';
import { usersRoutes } from '@/mods/users/users.routes';

const Blank = { render: () => null };

// Registry (frozen after slice 0, Staff-owned). Every module is listed by hand:
// import.meta.glob would hide these from the boundary check.
export const routes: readonly RouteRecordRaw[] = Object.freeze([
  { path: '/', component: Blank, meta: { home: true } },
  ...rolesRoutes,
  ...usersRoutes,
  ...authRoutes,
  ...auditRoutes,
  ...timelineRoutes,
  ...searchRoutes,
  ...contactsRoutes,
  ...companiesRoutes,
  ...dealsRoutes,
  ...activitiesRoutes,
  ...mailRoutes,
  ...segmentsRoutes,
  ...campaignsRoutes,
  ...ticketsRoutes,
  ...analyticsRoutes,
  ...aiRoutes,
  {
    path: '/:rest(.*)*',
    component: () => import('../pages/NotFoundPage.vue'),
    // Public, and inside the shell when someone is signed in (App.vue: layout app + a session),
    // so a mistyped address keeps the navigation.
    meta: { public: true, layout: 'app', title: 'Page not found' },
  },
]);
