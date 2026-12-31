// Documents only; tickets.api.ts sends them.
import { graphql } from '@/generated/gql';

export const TicketFields = graphql(`
  fragment TicketFields on Ticket {
    id
    ref
    subject
    description
    contactId
    contact {
      type
      id
      title
    }
    companyId
    company {
      type
      id
      title
    }
    priority
    status
    assignee {
      id
      name
    }
    firstResponseDueAt
    firstRespondedAt
    slaState
    closedAt
    csat {
      score
      comment
      at
    }
    lastActivityAt
    version
    createdAt
    updatedAt
  }
`);
export const TicketDetailFields = graphql(`
  fragment TicketDetailFields on TicketDetail {
    ticket {
      ...TicketFields
    }
    messages {
      id
      author {
        id
        name
      }
      body
      public
      at
    }
  }
`);
export const TicketsDoc = graphql(`
  query Tickets($filter: TicketFilter, $cursor: String, $first: Int) {
    tickets(filter: $filter, cursor: $cursor, first: $first) {
      total
      nextCursor
      items {
        ...TicketFields
      }
    }
  }
`);
export const TicketDoc = graphql(`
  query Ticket($id: ID!) {
    ticket(id: $id) {
      ...TicketDetailFields
    }
  }
`);
export const TicketRoutingDoc = graphql(`
  query TicketRouting {
    ticketRouting {
      agents {
        id
        name
        roleKey
        team
      }
    }
  }
`);
export const SupportAgentsDoc = graphql(`
  query SupportAgents {
    supportAgents {
      id
      name
      roleKey
      team
    }
  }
`);
// The ticket reply box shows AI draft or "Unavailable" from this (thin wrapper until c-insights'
// AiDraftButton is merged; see TicketAiDraft.vue).
export const TicketAiStatusDoc = graphql(`
  query TicketAiStatus {
    aiStatus {
      available
      provider
      model
    }
  }
`);
export const CsatRequestDoc = graphql(`
  query CsatRequest($token: String!) {
    csatRequest(token: $token) {
      ticketRef
      subject
      expiresAt
    }
  }
`);
// The queue's facts line: totals in the reader's scope, one round trip.
export const TicketCountsDoc = graphql(`
  query TicketCounts {
    all: tickets(first: 1) {
      total
    }
    breached: tickets(filter: { slaState: BREACHED }, first: 1) {
      total
    }
    atRisk: tickets(filter: { slaState: AT_RISK }, first: 1) {
      total
    }
  }
`);
