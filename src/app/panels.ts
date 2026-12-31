import type { PermissionKey } from '@/lib/authz/table';
import type { PanelEntry } from '@/lib/registry/types';
import type { RecordType } from '@/generated/schema';
import { activitiesPanels } from '@/mods/activities/activities.panels';
import { aiPanels } from '@/mods/ai/ai.panels';
import { analyticsPanels } from '@/mods/analytics/analytics.panels';
import { auditPanels } from '@/mods/audit/audit.panels';
import { authPanels } from '@/mods/auth/auth.panels';
import { campaignsPanels } from '@/mods/campaigns/campaigns.panels';
import { companiesPanels } from '@/mods/companies/companies.panels';
import { contactsPanels } from '@/mods/contacts/contacts.panels';
import { dealsPanels } from '@/mods/deals/deals.panels';
import { mailPanels } from '@/mods/mail/mail.panels';
import { rolesPanels } from '@/mods/roles/roles.panels';
import { searchPanels } from '@/mods/search/search.panels';
import { segmentsPanels } from '@/mods/segments/segments.panels';
import { ticketsPanels } from '@/mods/tickets/tickets.panels';
import { timelinePanels } from '@/mods/timeline/timeline.panels';
import { usersPanels } from '@/mods/users/users.panels';

// Registry (frozen after slice 0, Staff-owned): every record-page panel of every module.
// <RecordPanels :record> reads it (provided by App.vue) and filters by type and permission.
export const PANELS: readonly PanelEntry[] = Object.freeze(
  [
    ...rolesPanels,
    ...usersPanels,
    ...authPanels,
    ...auditPanels,
    ...timelinePanels,
    ...searchPanels,
    ...contactsPanels,
    ...companiesPanels,
    ...dealsPanels,
    ...activitiesPanels,
    ...mailPanels,
    ...segmentsPanels,
    ...campaignsPanels,
    ...ticketsPanels,
    ...analyticsPanels,
    ...aiPanels,
  ].sort((a, b) => a.order - b.order),
);

/** The panels of one record type the user may see, in order. */
export function panelsFor(
  type: RecordType,
  can: (key: PermissionKey) => boolean,
  panels: readonly PanelEntry[] = PANELS,
): PanelEntry[] {
  return panels.filter((panel) => panel.types.includes(type) && can(panel.requires));
}
