// Every GraphQL call of the tickets module lives here (eslint: no HTTP elsewhere).
import type {
  OpenTicketInput,
  TicketDetailFieldsFragment,
  TicketFieldsFragment,
  TicketFilter,
  TicketStatus,
} from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

import {
  AssignTicketDoc,
  CloseTicketDoc,
  OpenTicketDoc,
  ReplyToTicketDoc,
  SetRoutingPoolDoc,
  SetTicketStatusDoc,
  SubmitCsatDoc,
} from './documents/mutations.api';
import {
  CsatRequestDoc,
  MyOpenTicketCountDoc,
  SupportAgentsDoc,
  TicketCountsDoc,
  TicketDoc,
  TicketRoutingDoc,
  TicketsDoc,
} from './documents/queries.api';

export type Ticket = TicketFieldsFragment;
export type TicketDetail = TicketDetailFieldsFragment;
export type TicketMessage = TicketDetail['messages'][number];

export interface TicketsArgs {
  filter: TicketFilter;
  cursor: string | null;
  first: number;
}
export const fetchTickets = (args: TicketsArgs) => gql(TicketsDoc, args).then((d) => d.tickets);
export const fetchTicketCounts = () =>
  gql(TicketCountsDoc).then((d) => ({
    all: d.all.total,
    breached: d.breached.total,
    atRisk: d.atRisk.total,
  }));
export const fetchTicket = (id: string) => gql(TicketDoc, { id }).then((d) => d.ticket);
export const fetchTicketRouting = () => gql(TicketRoutingDoc).then((d) => d.ticketRouting.agents);
export const fetchSupportAgents = () => gql(SupportAgentsDoc).then((d) => d.supportAgents);
/** My assigned tickets that still need work: New, Open or Pending (the agents' nav count). */
export const countMyOpenTickets = () =>
  gql(MyOpenTicketCountDoc).then((d) => d.new.total + d.open.total + d.pending.total);

export const openTicket = (input: OpenTicketInput) =>
  gql(OpenTicketDoc, { input }).then((d) => d.openTicket);
export const replyToTicket = (id: string, body: string, isPublic: boolean) =>
  gql(ReplyToTicketDoc, { id, body, public: isPublic }).then((d) => d.replyToTicket);
export const setTicketStatus = (id: string, status: TicketStatus, expectedVersion: number) =>
  gql(SetTicketStatusDoc, { id, status, expectedVersion }).then((d) => d.setTicketStatus);
export const closeTicket = (id: string, expectedVersion: number) =>
  gql(CloseTicketDoc, { id, expectedVersion }).then((d) => d.closeTicket);
export const assignTicket = (id: string, assigneeId: string) =>
  gql(AssignTicketDoc, { id, assigneeId }).then((d) => d.assignTicket);
export const setRoutingPool = (agentIds: string[]) =>
  gql(SetRoutingPoolDoc, { agentIds }).then((d) => d.setRoutingPool.agents);

// Public CSAT page (no session): the token is a path segment, sent only as a variable.
export const fetchCsatRequest = (token: string) =>
  gql(CsatRequestDoc, { token }).then((d) => d.csatRequest);
export const submitCsat = (token: string, score: number, comment: string | null) =>
  gql(SubmitCsatDoc, { token, score, comment }).then((d) => d.submitCsat);
