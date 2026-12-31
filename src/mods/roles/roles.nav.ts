import type { NavEntry } from '@/lib/routing/nav';

import { HOME_PAGES } from './homePages';

export const rolesNav: NavEntry[] = HOME_PAGES.map(({ to, title, icon }) => ({
  to,
  label: title,
  icon,
  ownHome: true,
}));
