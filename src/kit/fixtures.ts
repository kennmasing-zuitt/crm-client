import { defineComponent, h } from 'vue';

import type { OwnerOption, RecordHit } from '../components/crm/keys';
import type { TimelineItem } from '../components/crm/timeline';
import type { PanelEntry } from '../lib/registry/types';

// Fixture data for kit.html only: Filipino names, PH companies, PHP amounts.

export const KIT_NOW = new Date('2026-12-31T06:30:00Z');

export const KIT_CONTACTS = [
  {
    id: 'c1',
    name: 'Maricel Dizon',
    company: 'Lakbay Freight Inc.',
    city: 'Quezon City',
    deals: 3,
    value: '₱1,240,000.00',
  },
  {
    id: 'c2',
    name: 'Ramon Aquino',
    company: 'Bukid Agri Supply',
    city: 'Davao City',
    deals: 1,
    value: '₱385,500.00',
  },
  {
    id: 'c3',
    name: 'Joanna Villareal',
    company: 'Pinas Solar Corp.',
    city: 'Cebu City',
    deals: 0,
    value: '₱0.00',
  },
  {
    id: 'c4',
    name: 'Eduardo Panganiban',
    company: 'Hiraya Printing',
    city: 'Makati',
    deals: 2,
    value: '₱92,000.00',
  },
];

export const KIT_TIMELINE: TimelineItem[] = [
  {
    id: 't1',
    at: '2026-12-31T05:05:00Z',
    kind: 'CALL_LOGGED',
    summary: 'Call with Maricel Dizon: connected, 12 min',
    actorName: 'Carmela Villanueva',
  },
  {
    id: 't2',
    at: '2026-12-31T02:40:00Z',
    kind: 'DEAL_STAGE_CHANGED',
    summary: 'Fleet tracking renewal moved to Proposal',
    actorName: 'Carmela Villanueva',
  },
  {
    id: 't3',
    at: '2026-12-30T08:15:00Z',
    kind: 'EMAIL_LOGGED',
    summary: 'Email: Revised quotation for 40 units',
    actorName: 'Antonio Bautista',
  },
  {
    id: 't4',
    at: '2026-12-29T01:00:00Z',
    kind: 'TICKET_OPENED',
    summary: 'TCK-26-0000412-7 GPS unit offline after firmware update',
    actorName: 'Flordeliza Torres',
  },
  {
    id: 't5',
    at: '2026-12-22T03:30:00Z',
    kind: 'NOTE_LOGGED',
    summary: 'Note: decision maker is the operations head, budget set in January',
    actorName: 'Carmela Villanueva',
  },
];

export const KIT_OWNERS: OwnerOption[] = [
  { id: 'u1', name: 'Antonio Bautista', team: 'NCR' },
  { id: 'u2', name: 'Carmela Villanueva', team: 'NCR' },
  { id: 'u3', name: 'Paolo Ramos', team: 'Cebu' },
];

const HITS: RecordHit[] = [
  { type: 'CONTACT', id: 'c1', title: 'Maricel Dizon', meta: 'Lakbay Freight Inc.' },
  { type: 'COMPANY', id: 'co1', title: 'Lakbay Freight Inc.', meta: 'Logistics · Quezon City' },
  { type: 'DEAL', id: 'd1', title: 'Fleet tracking renewal', meta: 'Proposal · ₱1,240,000' },
];
const GROUP: Partial<Record<RecordHit['type'], string>> = {
  CONTACT: 'Contacts',
  COMPANY: 'Companies',
  DEAL: 'Deals',
};
/** Palette rows for the kit: two characters before anything matches, like the real search. */
export function kitHits(q: string) {
  const term = q.trim().toLowerCase();
  if (term.length < 2) return [];
  return HITS.filter((hit) => hit.title.toLowerCase().includes(term)).map((hit) => ({
    id: `${hit.type}:${hit.id}`,
    title: hit.title,
    meta: hit.meta,
    group: GROUP[hit.type] ?? hit.type,
  }));
}
export async function kitSearch(q: string): Promise<RecordHit[]> {
  const term = q.toLowerCase();
  return HITS.filter((hit) => hit.title.toLowerCase().includes(term));
}

const block = (title: string, line: string) =>
  defineComponent({
    props: { record: { type: Object, required: true } },
    setup: () => () => [h('h2', { class: 't-section' }, title), h('p', { class: 't-meta' }, line)],
  });
export const KIT_PANELS: PanelEntry[] = [
  {
    id: 'deals',
    title: 'Deals',
    types: ['CONTACT'],
    requires: 'deals:read',
    order: 20,
    area: 'side',
    component: block('Deals 3', 'Fleet tracking renewal · Proposal'),
  },
  {
    id: 'tickets',
    title: 'Tickets',
    types: ['CONTACT'],
    requires: 'tickets:read',
    order: 30,
    area: 'side',
    component: block('Tickets 1', 'GPS unit offline · Open'),
  },
];
