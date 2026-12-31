import type { ModuleMocks } from '@/lib/registry/mocks';
import { activitiesMocks } from '@/mods/activities/activities.mocks';
import { aiMocks } from '@/mods/ai/ai.mocks';
import { analyticsMocks } from '@/mods/analytics/analytics.mocks';
import { auditMocks } from '@/mods/audit/audit.mocks';
import { authMocks } from '@/mods/auth/auth.mocks';
import { campaignsMocks } from '@/mods/campaigns/campaigns.mocks';
import { companiesMocks } from '@/mods/companies/companies.mocks';
import { contactsMocks } from '@/mods/contacts/contacts.mocks';
import { dealsMocks } from '@/mods/deals/deals.mocks';
import { mailMocks } from '@/mods/mail/mail.mocks';
import { rolesMocks } from '@/mods/roles/roles.mocks';
import { searchMocks } from '@/mods/search/search.mocks';
import { segmentsMocks } from '@/mods/segments/segments.mocks';
import { ticketsMocks } from '@/mods/tickets/tickets.mocks';
import { timelineMocks } from '@/mods/timeline/timeline.mocks';
import { usersMocks } from '@/mods/users/users.mocks';

// Registry (frozen after slice 0, Staff-owned): every module's mock-mode answers. Only the
// dev-only mock link imports this file (src/lib/http/mockLink.ts, VITE_API=mock).
export const MOCKS: Readonly<Record<string, ModuleMocks>> = Object.freeze({
  roles: rolesMocks,
  users: usersMocks,
  auth: authMocks,
  audit: auditMocks,
  timeline: timelineMocks,
  search: searchMocks,
  contacts: contactsMocks,
  companies: companiesMocks,
  deals: dealsMocks,
  activities: activitiesMocks,
  mail: mailMocks,
  segments: segmentsMocks,
  campaigns: campaignsMocks,
  tickets: ticketsMocks,
  analytics: analyticsMocks,
  ai: aiMocks,
});
