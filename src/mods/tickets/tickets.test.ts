// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';

import { GraphqlError } from '@/lib/errors/graphqlError';

import {
  closeTicket,
  fetchCsatRequest,
  fetchTicket,
  fetchTickets,
  replyToTicket,
  setTicketStatus,
  submitCsat,
} from './tickets.api';
import { signInAs, useMocks } from './tests/support';

// The module's documents against the contract (mock link) and the mock flows pages rely on.
const failure = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: GraphqlError) => e.code,
  );

describe('tickets api over the contract mock link', () => {
  beforeEach(() => {
    useMocks();
    signInAs('SUPPORT_AGENT', 'agent');
  });

  it('lists most urgent SLA first and narrows to my tickets', async () => {
    const all = await fetchTickets({ filter: {}, cursor: null, first: 20 });
    expect(all.total).toBe(all.items.length);
    expect(all.items[0]?.slaState).toBe('BREACHED');
    const mine = await fetchTickets({ filter: { mine: true }, cursor: null, first: 20 });
    expect(mine.items.length).toBeGreaterThan(0);
    expect(mine.items.every((t) => t.assignee?.id === 'mock-agent@crm.local')).toBe(true);
  });

  it('pages by cursor', async () => {
    const first = await fetchTickets({ filter: {}, cursor: null, first: 5 });
    expect(first.items).toHaveLength(5);
    const second = await fetchTickets({ filter: {}, cursor: first.nextCursor, first: 5 });
    expect(second.items[0]?.id).not.toBe(first.items[0]?.id);
  });

  it('a first public reply answers a NEW ticket and moves it to OPEN', async () => {
    const list = await fetchTickets({ filter: { status: 'NEW' }, cursor: null, first: 1 });
    const id = list.items[0]!.id;
    const note = await replyToTicket(id, 'Checking the logs.', false);
    expect(note.ticket.status).toBe('NEW');
    const reply = await replyToTicket(id, 'We are on it.', true);
    expect(reply.ticket.status).toBe('OPEN');
    expect(reply.ticket.firstRespondedAt).toBeTruthy();
    expect(reply.messages.at(-1)).toMatchObject({ body: 'We are on it.', public: true });
  });

  it('refuses a stale version and any change to a closed ticket', async () => {
    const { ticket } = await fetchTicket('mock-ticket-8');
    expect(await failure(setTicketStatus(ticket.id, 'PENDING', ticket.version + 5))).toBe(
      'VERSION_CONFLICT',
    );
    const closed = await closeTicket(ticket.id, ticket.version);
    expect(closed.status).toBe('CLOSED');
    expect(await failure(replyToTicket(ticket.id, 'late', true))).toBe('TICKET_STATE');
  });

  it('CSAT: a valid link is single use; an unknown one is refused', async () => {
    expect((await fetchCsatRequest('demo')).ticketRef).toMatch(/^TCK-/);
    expect(await submitCsat('demo', 5, null)).toBe(true);
    expect(await failure(fetchCsatRequest('demo'))).toBe('CSAT_ALREADY_SUBMITTED');
    expect(await failure(fetchCsatRequest('nope'))).toBe('CSAT_TOKEN_INVALID');
  });
});
