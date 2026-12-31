import { Kanban, LayoutDashboard, LifeBuoy, Megaphone } from 'lucide-vue-next';
import type { Component } from 'vue';

/** The role home pages that have no module yet. Each is shown only to the roles it is home for. */
export interface HomePage {
  to: string;
  title: string;
  icon: Component;
}

export const HOME_PAGES: HomePage[] = [
  { to: '/pipeline', title: 'Pipeline', icon: Kanban },
  { to: '/campaigns', title: 'Campaigns', icon: Megaphone },
  { to: '/tickets', title: 'Tickets', icon: LifeBuoy },
  { to: '/overview', title: 'Overview', icon: LayoutDashboard },
];
