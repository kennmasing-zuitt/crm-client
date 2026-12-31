import type { HeadingFact, PaletteDestination } from '../components/ui';
import type { TimelineItem } from '../components/crm/timeline';

// Fixture data for the Weighted Ledger marks in kit.html: PH companies, whole-peso deal values.

export const KIT_FACTS: HeadingFact[] = [
  { value: 74, label: 'deals' },
  { value: '₱180,172,000', label: 'total' },
  { value: '₱66,936,000', label: 'weighted' },
];
export const KIT_RECORD_FACTS: HeadingFact[] = [
  { value: 'Procurement head' },
  { lead: 'Owner', value: 'Andrea Reyes' },
  { lead: 'Deal', value: 'Proposal' },
  { value: '₱2,480,000.00', label: 'open' },
  { lead: 'Ticket', value: 'TCK-26-0000412-7' },
];

/** Deals in one stage: value in whole pesos; the bar's ink is the stage weight. */
export const KIT_STAGE = { label: 'Proposal', weightPct: 50 };
export const KIT_DEALS = [
  { id: 'd1', name: 'Handheld printers, 50', company: 'Visayas Cold Chain', value: 3103000 },
  { id: 'd2', name: 'Annual support renewal', company: 'Ortigas Print House', value: 3101000 },
  { id: 'd3', name: 'Cold-chain sensors', company: 'Bulacan Jewellers', value: 2517000 },
  { id: 'd4', name: 'POS rollout, 40 units', company: 'Banahaw Foods', value: 2480000 },
  { id: 'd5', name: 'WMS licence, 3 sites', company: 'Pampanga Poultry', value: 1993000 },
];
export const KIT_LARGEST = 4372000;
const PESO = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 0 });
export const peso = (n: number) => `₱${PESO.format(n)}`;

export const KIT_UPCOMING: TimelineItem[] = [
  {
    id: 's1',
    at: '2027-01-04T02:00:00Z',
    kind: 'TASK_CREATED',
    summary: 'Follow up on revised quote',
    actorName: 'Andrea Reyes',
    scheduled: true,
  },
  {
    id: 's2',
    at: '2027-01-06T06:00:00Z',
    kind: 'MEETING_LOGGED',
    summary: 'Site visit, Calamba plant',
    actorName: 'Andrea Reyes',
    scheduled: true,
  },
];

export const KIT_DESTINATIONS: PaletteDestination[] = [
  { to: '/today', label: 'My day', section: null },
  { to: '/contacts', label: 'Contacts', section: null },
  { to: '/companies', label: 'Companies', section: null },
  { to: '/pipeline', label: 'Pipeline', section: null },
  { to: '/segments', label: 'Segments', section: 'Marketing' },
  { to: '/forecast', label: 'Forecast', section: 'Insights' },
  { to: '/admin/accounts', label: 'Accounts', section: 'Admin' },
];

/** One kind per tag (contract/timeline-kinds.json). */
export const KIT_KINDS = [
  'CALL_LOGGED',
  'EMAIL_LOGGED',
  'MEETING_LOGGED',
  'NOTE_LOGGED',
  'TASK_CREATED',
  'TICKET_CSAT_RECEIVED',
  'TICKET_OPENED',
  'DEAL_WON',
  'CAMPAIGN_SENT',
  'SEGMENT_CREATED',
  'CONTACT_CREATED',
  'COMPANY_UPDATED',
  'ACTIVITY_UPDATED',
];
