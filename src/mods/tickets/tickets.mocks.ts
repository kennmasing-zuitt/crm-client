import type { TicketFilter, TicketStatus } from '@/generated/gql/graphql';
import type { ModuleMocks } from '@/lib/registry/mocks';

import { MOCK_AGENTS, type MockTicket } from './mocks/fixtures';
import { bump, detail, find, list, me, messages, refuse, state, tickets } from './mocks/store';

// Mock-mode answers (VITE_API=mock, development only); state lives in mocks/store.ts.
export const ticketsMocks: ModuleMocks = {
  Query: {
    tickets: ({ filter, cursor, first }) => {
      const all = list((filter ?? {}) as TicketFilter);
      const from = Number(cursor ?? 0);
      const size = Number(first ?? 20);
      const end = from + size;
      return {
        items: all.slice(from, end),
        total: all.length,
        nextCursor: end < all.length ? String(end) : null,
      };
    },
    ticket: ({ id }) => detail(find(id)),
    ticketRouting: () => ({ agents: state.pool }),
    csatRequest: ({ token }) => {
      if (token === 'used' || (token === 'demo' && state.csatUsed))
        throw refuse('CSAT_ALREADY_SUBMITTED', 'This rating has already been sent.');
      if (token !== 'demo')
        throw refuse('CSAT_TOKEN_INVALID', 'This link is not valid or has expired.');
      return {
        ticketRef: tickets[1]!.ref,
        subject: tickets[1]!.subject,
        expiresAt: new Date(Date.now() + 13 * 864e5).toISOString(),
      };
    },
  },
  Mutation: {
    openTicket: ({ input }) => {
      const i = input as {
        subject: string;
        description: string;
        contactId: string;
        priority?: string;
      };
      const now = new Date().toISOString();
      const t: MockTicket = {
        ...tickets[0]!,
        id: `mock-ticket-${tickets.length + 1}`,
        ref: `TCK-26-${String(3000 + tickets.length).padStart(7, '0')}-1`,
        subject: i.subject.trim(),
        description: i.description.trim(),
        priority: (i.priority ?? 'NORMAL') as MockTicket['priority'],
        status: 'NEW',
        slaState: 'ON_TRACK',
        assignee: state.pool[tickets.length % Math.max(state.pool.length, 1)] ?? null,
        firstRespondedAt: null,
        firstResponseDueAt: new Date(Date.now() + 4 * 3_600_000).toISOString(),
        closedAt: null,
        csat: null,
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      tickets.unshift(t);
      messages.set(t.id, [
        {
          id: `${t.id}-m1`,
          author: { id: t.contactId, name: t.contact.title },
          body: t.description,
          public: true,
          at: now,
        },
      ]);
      return t;
    },
    replyToTicket: ({ id, body, public: isPublic }) => {
      const t = find(id);
      if (t.status === 'CLOSED') throw refuse('TICKET_STATE', 'This ticket is closed.');
      const at = new Date().toISOString();
      messages.get(t.id)?.push({
        id: `${t.id}-m${Date.now()}`,
        author: me(),
        body: String(body).trim(),
        public: Boolean(isPublic),
        at,
      });
      if (isPublic && !t.firstRespondedAt) {
        t.firstRespondedAt = at;
        t.slaState = Date.parse(at) <= Date.parse(t.firstResponseDueAt) ? 'MET' : 'BREACHED';
        if (t.status === 'NEW') t.status = 'OPEN';
      }
      t.version += 1;
      return detail(t);
    },
    setTicketStatus: ({ id, status, expectedVersion }) => {
      const t = find(id);
      bump(t, expectedVersion);
      t.status = status as TicketStatus;
      return t;
    },
    closeTicket: ({ id, expectedVersion }) => {
      const t = find(id);
      bump(t, expectedVersion);
      t.status = 'CLOSED';
      t.closedAt = new Date().toISOString();
      return t;
    },
    assignTicket: ({ id, assigneeId }) => {
      const t = find(id);
      const agent = MOCK_AGENTS.find((a) => a.id === assigneeId);
      if (!agent) throw refuse('AGENT_NOT_ELIGIBLE', 'Choose an active Support Agent.');
      t.assignee = { id: agent.id, name: agent.name };
      t.version += 1;
      return t;
    },
    setRoutingPool: ({ agentIds }) => {
      state.pool = (agentIds as string[])
        .map((id) => MOCK_AGENTS.find((a) => a.id === id)!)
        .filter(Boolean);
      return { agents: state.pool };
    },
    submitCsat: ({ token }) => {
      if (token !== 'demo' || state.csatUsed)
        throw refuse('CSAT_ALREADY_SUBMITTED', 'This rating has already been sent.');
      state.csatUsed = true;
      return true;
    },
  },
};
