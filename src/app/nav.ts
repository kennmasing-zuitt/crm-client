import type { PermissionKey } from '@/lib/authz/table';
import type { NavEntry, NavSection } from '@/lib/registry/types';
import { activitiesNav } from '@/mods/activities/activities.nav';
import { aiNav } from '@/mods/ai/ai.nav';
import { analyticsNav } from '@/mods/analytics/analytics.nav';
import { auditNav } from '@/mods/audit/audit.nav';
import { authNav } from '@/mods/auth/auth.nav';
import { campaignsNav } from '@/mods/campaigns/campaigns.nav';
import { companiesNav } from '@/mods/companies/companies.nav';
import { contactsNav } from '@/mods/contacts/contacts.nav';
import { dealsNav } from '@/mods/deals/deals.nav';
import { mailNav } from '@/mods/mail/mail.nav';
import { rolesNav } from '@/mods/roles/roles.nav';
import { searchNav } from '@/mods/search/search.nav';
import { segmentsNav } from '@/mods/segments/segments.nav';
import { ticketsNav } from '@/mods/tickets/tickets.nav';
import { timelineNav } from '@/mods/timeline/timeline.nav';
import { usersNav } from '@/mods/users/users.nav';

// Registry (frozen after slice 0, Staff-owned): every module's nav entries, lined up. Each
// module owns its own <m>.nav.ts; this file only fixes the order and the section labels.

/**
 * Nav blocks top to bottom (DECISIONS 17, a1 Ledger Strict): the daily work block has no label,
 * then Marketing, Insights and Admin, each holding the module sections listed.
 */
export const SECTIONS: readonly { key: string; label: string | null; holds: NavSection[] }[] =
  Object.freeze([
    { key: 'work', label: null, holds: ['work', 'customers', 'sales', 'service'] },
    { key: 'marketing', label: 'Marketing', holds: ['marketing'] },
    { key: 'insights', label: 'Insights', holds: ['insights'] },
    { key: 'admin', label: 'Admin', holds: ['admin'] },
  ]);

const ORDER = [
  '/today',
  '/tasks',
  '/contacts',
  '/companies',
  '/pipeline',
  '/tickets',
  '/segments',
  '/campaigns',
  '/outbox',
  '/forecast',
  '/reports',
  '/admin/accounts',
  '/admin/routing',
  '/admin/security',
  '/admin/audit',
];
const rank = (entry: NavEntry) => {
  const at = ORDER.indexOf(entry.to);
  if (at === -1) throw new Error(`nav: ${entry.to} has no place in src/app/nav.ts ORDER`);
  return at;
};

export const NAV: readonly NavEntry[] = Object.freeze(
  [
    ...activitiesNav,
    ...contactsNav,
    ...companiesNav,
    ...dealsNav,
    ...analyticsNav,
    ...ticketsNav,
    ...segmentsNav,
    ...campaignsNav,
    ...mailNav,
    ...aiNav,
    ...usersNav,
    ...authNav,
    ...auditNav,
    ...rolesNav,
    ...timelineNav,
    ...searchNav,
  ].sort((a, b) => rank(a) - rank(b)),
);

export interface NavGroup {
  key: string;
  label: string | null;
  entries: NavEntry[];
}

/** The entries a user may see, grouped into the nav blocks; empty blocks are left out. */
export function navFor(can: (key: PermissionKey) => boolean): NavGroup[] {
  const visible = NAV.filter((entry) => can(entry.perm));
  return SECTIONS.map(({ key, label, holds }) => ({
    key,
    label,
    entries: visible.filter((entry) => holds.includes(entry.section)),
  })).filter((group) => group.entries.length > 0);
}
