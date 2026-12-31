import { mockPerson } from '@/lib/registry/mockPeople';
import type { MockValue } from '@/lib/registry/mocks';
import type { Activity, Deal, Ticket } from '@/generated/schema';
import { addDays, manilaDateKey, manilaInstant } from '@/lib/format/dates';

// Mock-mode data (VITE_API=mock, development only), dated from today so My day always fills.

type Ref = { type: 'CONTACT' | 'COMPANY' | 'DEAL' | 'TICKET'; id: string; title: string };
export type MockActivity = MockValue<Activity> & { id: string; version: number };

// Tasks are assigned to the manager demo account (the account mock mode is walked with).
const ME = mockPerson('manager');
const contact = (id: string, title: string): Ref => ({ type: 'CONTACT', id, title });
const company = (id: string, title: string): Ref => ({ type: 'COMPANY', id, title });

export const CONTACTS = [
  contact('c-101', 'Maria Theresa Villanueva'),
  contact('c-102', 'Ramon Aquino'),
  contact('c-103', 'Josefina Tan'),
  contact('c-104', 'Ricardo Lim'),
  contact('c-105', 'Angelica Ramos'),
];
export const COMPANIES = [
  company('co-201', 'Banahaw Foods Corp.'),
  company('co-202', 'Kalayaan Logistics'),
  company('co-203', 'Visayas Cold Chain'),
  company('co-204', 'Makiling Pharma'),
  company('co-205', 'Baguio Bakeries'),
];

/** A title for a linked id the fixtures know, or a plain one. */
export function titleFor(type: Ref['type'], id: string): string {
  const known = [...CONTACTS, ...COMPANIES].find((r) => r.id === id);
  return known?.title ?? `${type[0]}${type.slice(1).toLowerCase()} ${id}`;
}

function task(n: number, subject: string, due: number, who: number, done = false): MockActivity {
  const today = manilaDateKey(new Date());
  const dueOn = addDays(today, due);
  return {
    id: `t-${n}`,
    kind: 'TASK',
    subject,
    body: '',
    occurredAt: manilaInstant(addDays(today, Math.min(due, 0) - 2), '09:00'),
    dueOn,
    doneAt: done ? manilaInstant(addDays(today, due + 1), '16:20') : null,
    assignee: ME,
    owner: ME,
    links: { contacts: [CONTACTS[who]!], company: COMPANIES[who]!, deal: null, ticket: null },
    version: 1,
  };
}

export function seedTasks(): MockActivity[] {
  return [
    task(1, 'Send signed contract', -2, 1),
    task(2, 'Call back about revised quote', -1, 0),
    task(3, 'Prepare WMS demo script', 0, 2),
    task(4, 'Review proposal v2', 0, 3),
    task(5, 'Email price list', 0, 4),
    task(6, 'Confirm site visit', 3, 0),
    task(7, 'Renewal check-in', 6, 2),
    task(8, 'Collect signed NDA', -4, 3, true),
    task(9, 'Send meeting notes', -3, 4, true),
  ];
}

function hoursFromNow(h: number): string {
  return new Date(Date.now() + h * 3_600_000).toISOString();
}

export function staleDeals(): MockValue<Deal>[] {
  const today = manilaDateKey(new Date());
  const deal = (id: string, title: string, amount: number, stage: Deal['stage'], days: number) => ({
    id,
    title,
    amount,
    stage,
    company: COMPANIES[Number(id.slice(-1)) % 5]!,
    lastActivityAt: manilaInstant(addDays(today, -days), '10:00'),
  });
  return [
    deal('d-301', 'Queue display boards', 111_800_000, 'PROPOSAL', 14),
    deal('d-302', 'Data cleanup project', 224_000_000, 'LEAD', 11),
    deal('d-303', 'Cold-chain sensors', 455_400_000, 'QUALIFIED', 11),
    deal('d-304', 'Loyalty app', 298_700_050, 'QUALIFIED', 9),
  ];
}

export function followUps(): MockValue<Deal>[] {
  const today = manilaDateKey(new Date());
  return [
    {
      id: 'd-311',
      title: 'POS rollout',
      stage: 'PROPOSAL',
      company: COMPANIES[0]!,
      followUpOn: today,
      followUpNote: 'Revised quote with 3-year support',
    },
    {
      id: 'd-312',
      title: 'Sensor trial',
      stage: 'QUALIFIED',
      company: COMPANIES[2]!,
      followUpOn: addDays(today, -1),
      followUpNote: null,
    },
    {
      id: 'd-313',
      title: 'Colocation contract',
      stage: 'NEGOTIATION',
      company: COMPANIES[3]!,
      followUpOn: today,
      followUpNote: 'Legal review',
    },
  ];
}

export function breachingTickets(): MockValue<Ticket>[] {
  return [
    {
      id: 'k-401',
      ref: 'TCK-26-0002091-4',
      subject: 'Scanner firmware rollback',
      slaState: 'BREACHED',
      firstResponseDueAt: hoursFromNow(-2.3),
      company: COMPANIES[1]!,
      contact: CONTACTS[1]!,
    },
    {
      id: 'k-402',
      ref: 'TCK-26-0002087-9',
      subject: 'POS offline after update',
      slaState: 'AT_RISK',
      firstResponseDueAt: hoursFromNow(1.2),
      company: COMPANIES[0]!,
      contact: CONTACTS[0]!,
    },
  ];
}

export { ME };
