import type { SlaState, TicketPriority, TicketStatus } from '@/generated/gql/graphql';

// Mock-mode data (VITE_API=mock, development only): Philippine service desk tickets around the
// browser's today, so the queue, a ticket page and the CSAT page can be walked without a server.
const AGENTS = [
  { id: 'mock-agent@crm.local', name: 'Flordeliza Torres' },
  { id: 'mock-agent2@crm.local', name: 'Ramil Garcia' },
  { id: 'mock-agent3@crm.local', name: 'Joy Navarro' },
];
export const MOCK_AGENTS = AGENTS.map((a) => ({ ...a, team: null }));

// subject | contact | company | priority | status | hours since opened | SLA state
const ROWS =
  `POS offline after firmware update|Maria Theresa Villanueva|Banahaw Foods Corp.|HIGH|OPEN|2|AT_RISK
Receipt printer jams on lane 3|Maria Theresa Villanueva|Banahaw Foods Corp.|NORMAL|CLOSED|210|MET
Payroll export missing night differential|Rodel Manalo|Kalayaan Logistics|URGENT|NEW|6|BREACHED
Cannot add a second warehouse|Lorna Pascual|Mindanao Agri Supply|NORMAL|PENDING|30|MET
Invoice VAT line rounds wrong|Jerome Lacson|Bacolod Sugar Traders|HIGH|NEW|1|ON_TRACK
Scanner pairing drops on Wi-Fi switch|Grace Ocampo|Ilocos Retail Group|LOW|RESOLVED|50|MET
User accounts locked after password policy|Danilo Ramos|Cebu Harbour Freight|HIGH|OPEN|26|BREACHED
BIR report shows last month|Ana Liza Mercado|Pampanga Poultry Inc.|NORMAL|OPEN|4|ON_TRACK
Loyalty points not credited|Vilma Recto|Batangas Coffee Co.|LOW|CLOSED|400|MET
Branch dashboard loads slowly|Noel Bautista|Davao Fresh Markets|NORMAL|NEW|0.5|ON_TRACK
Delivery receipts print blank|Rowena Castro|Iloilo Hardware Depot|HIGH|PENDING|72|MET
Price list import fails at row 214|Edgardo Cruz|Laguna Builders Supply|URGENT|OPEN|9|BREACHED`
    .split('\n')
    .map((line) => line.split('|'));

const HOUR = 3_600_000;
const iso = (ms: number) => new Date(ms).toISOString();

export function buildTickets(now = Date.now()) {
  return ROWS.map(([subject = '', contact = '', company = '', priority, status, hours, sla], i) => {
    const created = now - Number(hours) * HOUR;
    // Tickets 1 and 2 share a requester, so the ticket page lists an earlier ticket.
    const who = i === 1 ? 1 : i + 1;
    const met = sla === 'MET';
    const closed = status === 'CLOSED';
    const year = new Date(created).getUTCFullYear() % 100;
    return {
      id: `mock-ticket-${i + 1}`,
      ref: `TCK-${year}-${String(2087 - i).padStart(7, '0')}-${(i * 7) % 10}`,
      subject,
      description: `${subject}. Reported by ${contact}.`,
      contactId: `mock-contact-${who}`,
      contact: { type: 'CONTACT' as const, id: `mock-contact-${who}`, title: contact },
      companyId: `mock-company-${who}`,
      company: { type: 'COMPANY' as const, id: `mock-company-${who}`, title: company },
      priority: priority as TicketPriority,
      status: status as TicketStatus,
      assignee: i === 9 ? null : AGENTS[i % 3]!,
      firstResponseDueAt: iso(created + 4 * HOUR),
      firstRespondedAt: met ? iso(created + 0.6 * HOUR) : null,
      slaState: sla as SlaState,
      closedAt: closed ? iso(created + 6 * HOUR) : null,
      csat:
        closed && i === 1
          ? {
              score: 4,
              comment: 'Quick fix, but the first reply took most of the morning.',
              at: iso(created + 23 * HOUR),
            }
          : null,
      lastActivityAt: iso(created + HOUR),
      version: 1,
      createdAt: iso(created),
      updatedAt: iso(created + HOUR),
    };
  });
}
export type MockTicket = ReturnType<typeof buildTickets>[number];

export function buildMessages(t: MockTicket) {
  const at = Date.parse(t.createdAt);
  const customer = { id: t.contactId, name: t.contact.title };
  const agent = t.assignee ?? AGENTS[0]!;
  const out = [
    { id: `${t.id}-m1`, author: customer, body: t.description, public: true, at: t.createdAt },
  ];
  if (t.firstRespondedAt) {
    out.push({
      id: `${t.id}-m2`,
      author: agent,
      body: 'Thanks for the report. We are checking it now and will update you within the hour.',
      public: true,
      at: t.firstRespondedAt,
    });
  }
  out.push({
    id: `${t.id}-m3`,
    author: agent,
    body: 'Matches the known issue on the 4.12 release; rollback to 4.11.3 fixed it at Pampanga Poultry.',
    public: false,
    at: iso(at + 0.8 * HOUR),
  });
  return out;
}
