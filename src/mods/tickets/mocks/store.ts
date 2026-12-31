import { GraphQLError } from 'graphql';

import type { TicketFilter } from '@/generated/gql/graphql';

import { buildMessages, buildTickets, MOCK_AGENTS, type MockTicket } from './fixtures';

// Mock-mode answers (VITE_API=mock, development only), kept in memory for the tab so a reply,
// a status change or a close shows on the next read. CSAT tokens: "demo" is valid, "used" was
// already answered, anything else is unknown.
export const tickets = buildTickets();
export const messages = new Map(tickets.map((t) => [t.id, buildMessages(t)]));
export const state = { pool: MOCK_AGENTS.slice(), csatUsed: false };
const URGENCY = ['BREACHED', 'AT_RISK', 'ON_TRACK', 'MET'];

export const refuse = (code: string, message: string, extra: Record<string, unknown> = {}) =>
  new GraphQLError(message, { extensions: { code, ...extra } });
export const me = () => {
  const raw = sessionStorage.getItem('crm-mock-session');
  const email = raw ? (JSON.parse(raw) as { email: string }).email : '';
  return MOCK_AGENTS.find((a) => a.id === `mock-${email}`) ?? { id: 'mock-admin', name: 'Admin' };
};
export function find(id: unknown): MockTicket {
  const t = tickets.find((x) => x.id === id);
  if (!t) throw refuse('NOT_FOUND', 'Ticket not found.');
  return t;
}
export function bump(t: MockTicket, version: unknown) {
  if (t.status === 'CLOSED') throw refuse('TICKET_STATE', 'This ticket is closed.');
  if (version !== t.version)
    throw refuse('VERSION_CONFLICT', 'Someone changed this ticket. Reload it.', {
      currentVersion: t.version,
    });
  t.version += 1;
  t.updatedAt = new Date().toISOString();
}
export const detail = (t: MockTicket) => ({ ticket: t, messages: messages.get(t.id) ?? [] });

export function list(filter: TicketFilter) {
  return tickets
    .filter(
      (t) =>
        (!filter.status || t.status === filter.status) &&
        (!filter.slaState || t.slaState === filter.slaState) &&
        (!filter.mine || t.assignee?.id === me().id) &&
        (!filter.contactId || t.contactId === filter.contactId) &&
        (!filter.companyId || t.companyId === filter.companyId),
    )
    .sort((a, b) => URGENCY.indexOf(a.slaState) - URGENCY.indexOf(b.slaState));
}
