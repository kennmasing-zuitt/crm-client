import { GraphQLError } from 'graphql';

import type { ModuleMocks } from '@/lib/registry/mocks';

// Mock-mode answers (VITE_API=mock, development only), in memory for the tab. Segment ids and
// names match segments.mocks.ts; "mock-segment-3" sends with no recipient (SEGMENT_EMPTY).
const SEGMENTS: Record<string, string> = {
  'mock-segment-1': 'Cebu customers',
  'mock-segment-2': 'December birthdays',
  'mock-segment-3': 'Quiet prospects',
  'mock-segment-4': 'Retail and food chains',
};
const RECIPIENTS: Record<string, number> = {
  'mock-segment-1': 16,
  'mock-segment-2': 9,
  'mock-segment-4': 27,
};
interface CampaignInput {
  name: string;
  segmentId: string;
  subject: string;
  bodyText: string;
}
const at = (day: number) => `2026-12-${String(day).padStart(2, '0')}T02:30:00.000Z`;
const campaign = (n: number, input: CampaignInput, queuedDay: number | null) => ({
  id: `mock-campaign-${n}`,
  ...input,
  segmentName: SEGMENTS[input.segmentId] ?? 'Segment',
  status: queuedDay ? ('QUEUED' as const) : ('DRAFT' as const),
  recipientCount: queuedDay ? (RECIPIENTS[input.segmentId] ?? 0) : null,
  queuedAt: queuedDay ? at(queuedDay) : null,
  version: 1,
  createdAt: at(20),
  updatedAt: at(queuedDay ?? 29),
});
const campaigns = [
  campaign(
    1,
    {
      name: 'Cebu year-end promo',
      segmentId: 'mock-segment-1',
      subject: 'Year-end pricing for Cebu partners',
      bodyText: 'Magandang araw!\n\nOur year-end pricing runs until 15 January.',
    },
    22,
  ),
  campaign(
    2,
    {
      name: 'December birthday greetings',
      segmentId: 'mock-segment-2',
      subject: 'Happy birthday from the team',
      bodyText: 'Maligayang kaarawan! A small thank-you is waiting at your next order.',
    },
    1,
  ),
  campaign(
    3,
    {
      name: 'Retail Q1 webinar',
      segmentId: 'mock-segment-4',
      subject: 'Join our Q1 retail webinar',
      bodyText: 'We are hosting a short webinar on stock planning on 14 January, 10:00.',
    },
    null,
  ),
];
const refuse = (code: string, message: string, extensions: Record<string, unknown> = {}) =>
  new GraphQLError(message, { extensions: { code, ...extensions } });
function find(id: unknown) {
  const c = campaigns.find((x) => x.id === id);
  if (!c) throw refuse('NOT_FOUND', 'Campaign not found.');
  return c;
}
function editable(c: (typeof campaigns)[number], version: unknown) {
  if (c.status !== 'DRAFT') throw refuse('CAMPAIGN_STATE', 'This campaign was already sent.');
  if (version !== c.version)
    throw refuse('VERSION_CONFLICT', 'Someone changed this campaign. Reload it.', {
      currentVersion: c.version,
    });
}
const newest = () => campaigns.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

export const campaignsMocks: ModuleMocks = {
  Query: {
    campaigns: () => newest(),
    campaign: ({ id }) => find(id),
  },
  Mutation: {
    createCampaign: ({ input }) => {
      const c = campaign(campaigns.length + 1, input as CampaignInput, null);
      c.createdAt = c.updatedAt = new Date().toISOString();
      campaigns.push(c);
      return c;
    },
    updateCampaign: ({ id, expectedVersion, input }) => {
      const c = find(id);
      editable(c, expectedVersion);
      const i = input as CampaignInput;
      Object.assign(c, i, {
        segmentName: SEGMENTS[i.segmentId] ?? 'Segment',
        version: c.version + 1,
        updatedAt: new Date().toISOString(),
      });
      return c;
    },
    sendCampaign: ({ id, expectedVersion }) => {
      const c = find(id);
      editable(c, expectedVersion);
      const recipients = RECIPIENTS[c.segmentId] ?? 0;
      if (!recipients) throw refuse('SEGMENT_EMPTY', 'No contact in this segment has an email.');
      const now = new Date().toISOString();
      Object.assign(c, {
        status: 'QUEUED',
        recipientCount: recipients,
        queuedAt: now,
        updatedAt: now,
        version: c.version + 1,
      });
      return c;
    },
  },
};
