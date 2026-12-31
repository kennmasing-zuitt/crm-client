import { addDays, manilaDateKey } from '@/lib/format/dates';

import type { Deal } from '../deals.api';
import { STAGE_WEIGHT, STAGES } from '../lib/stages';

// Mock-mode deals (VITE_API=mock, development only): Philippine companies and people, amounts
// ₱50,000-₱5,000,000 in centavos, dates relative to today so the board always looks current.
// Owner ids match the mock session's ids (`mock-<email>`), so Mine works in mock mode.
export const MOCK_OWNERS = [
  { id: 'mock-manager@crm.local', name: 'Antonio Bautista' },
  { id: 'mock-rep@crm.local', name: 'Carmela Villanueva' },
  { id: 'mock-rep2@crm.local', name: 'Paolo Aquino' },
  { id: 'mock-rep3@crm.local', name: 'Kristine Lim' },
];
export const MOCK_TEAM = new Set(MOCK_OWNERS.map((o) => o.id));

const COMPANIES = [
  'Iloilo Sugar Central',
  'Tagaytay Resorts',
  'Visayas Cold Chain',
  'Davao Fruit Exporters',
  'Ilocos Textile Mills',
  'Bulacan Jewellers',
  'Mabini Shipping',
  'Pasig Riverworks',
  'Ortigas Print House',
  'Makiling Pharma',
  'Cavite Electronics',
  'Banahaw Foods',
  'Pampanga Poultry',
  'Kalayaan Logistics',
  'Zambales Mining',
  'Batangas Port Services',
];
const CONTACTS = [
  'Ana Dimaculangan',
  'Ramon Villafuerte',
  'Liza Manalo',
  'Jerome Tolentino',
  'Grace Pangilinan',
  'Noel Bernardo',
  'Rowena Castillo',
  'Dennis Ocampo',
];
const TITLES = [
  'Time-and-attendance',
  'Warehouse Wi-Fi',
  'Queue display boards',
  'Cold-chain sensors',
  'Handheld printers, 50',
  'Colocation, 4 racks',
  'HR portal',
  'POS rollout, 40 units',
  'Payroll module',
  'Route planning add-on',
  'Solar monitoring',
  'Dispatch console',
  'WMS licence, 3 sites',
  'Mobile sales app',
  'Self-checkout pilot',
  'Loyalty app',
  'Kiosk pilot, 12 units',
  'Uptime monitoring',
];
const LOST = ['PRICE', 'COMPETITOR', 'NO_BUDGET', 'NO_DECISION', 'TIMING', 'OTHER'] as const;
// Stage of deal i: more early deals than late ones, a few closed.
const SPREAD = [
  0, 0, 1, 0, 2, 1, 3, 0, 1, 2, 4, 0, 1, 3, 2, 5, 0, 1, 2, 4, 3, 0, 1, 5, 2, 0, 3, 1, 4, 2, 0, 1, 5,
  3, 2, 0,
];

function instant(key: string, time = '10:00') {
  return new Date(`${key}T${time}:00+08:00`).toISOString();
}

export function mockDeals(today = manilaDateKey()): Deal[] {
  return SPREAD.map((s, i) => {
    const stage = STAGES[s]!;
    const company = COMPANIES[(i * 5) % COMPANIES.length]!;
    const contact = CONTACTS[(i * 3) % CONTACTS.length]!;
    const amount = (50_000 + ((i * 137_911) % 4_950_000)) * 100;
    const closed = stage === 'WON' || stage === 'LOST';
    const idle = i % 6 === 1 ? 9 + (i % 5) : i % 4;
    const follow = closed || i % 5 === 3 ? null : addDays(today, (i % 9) - 3);
    return {
      id: `mock-deal-${i + 1}`,
      title: TITLES[i % TITLES.length]!,
      amount,
      stage,
      probability: STAGE_WEIGHT[stage],
      weighted: Math.round((amount * STAGE_WEIGHT[stage]) / 100),
      companyId: `mock-company-${(i * 5) % COMPANIES.length}`,
      company: {
        type: 'COMPANY',
        id: `mock-company-${(i * 5) % COMPANIES.length}`,
        title: company,
      },
      contactIds: [`mock-contact-${(i * 3) % CONTACTS.length}`],
      contacts: [
        { type: 'CONTACT', id: `mock-contact-${(i * 3) % CONTACTS.length}`, title: contact },
      ],
      owner: MOCK_OWNERS[i % MOCK_OWNERS.length]!,
      expectedCloseOn: addDays(today, 10 + ((i * 11) % 80)),
      closedAt: closed ? instant(addDays(today, -(i % 40) - 2)) : null,
      lostReason: stage === 'LOST' ? LOST[i % LOST.length]! : null,
      lostNote: stage === 'LOST' && i % 2 ? 'Went with the incumbent vendor.' : null,
      followUpOn: follow,
      followUpNote: follow ? 'Call about the revised quote.' : null,
      followUpDue: false,
      stale: false,
      nextActivity: { state: 'NONE', at: null },
      lastActivityAt: instant(addDays(today, -idle), '15:20'),
      stageChangedAt: instant(addDays(today, -(i % 20) - 1), '09:10'),
      position: (i + 1) * 1000,
      version: 1,
      createdAt: instant(addDays(today, -60 + (i % 30))),
      updatedAt: instant(addDays(today, -idle)),
    } satisfies Deal;
  });
}
