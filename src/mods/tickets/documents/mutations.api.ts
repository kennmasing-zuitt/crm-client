// Documents only; tickets.api.ts sends them.
import { graphql } from '@/generated/gql';

export const OpenTicketDoc = graphql(`
  mutation OpenTicket($input: OpenTicketInput!) {
    openTicket(input: $input) {
      ...TicketFields
    }
  }
`);
export const ReplyToTicketDoc = graphql(`
  mutation ReplyToTicket($id: ID!, $body: String!, $public: Boolean!) {
    replyToTicket(id: $id, body: $body, public: $public) {
      ...TicketDetailFields
    }
  }
`);
export const SetTicketStatusDoc = graphql(`
  mutation SetTicketStatus($id: ID!, $status: TicketStatus!, $expectedVersion: Int!) {
    setTicketStatus(id: $id, status: $status, expectedVersion: $expectedVersion) {
      ...TicketFields
    }
  }
`);
export const CloseTicketDoc = graphql(`
  mutation CloseTicket($id: ID!, $expectedVersion: Int!) {
    closeTicket(id: $id, expectedVersion: $expectedVersion) {
      ...TicketFields
    }
  }
`);
export const AssignTicketDoc = graphql(`
  mutation AssignTicket($id: ID!, $assigneeId: ID!) {
    assignTicket(id: $id, assigneeId: $assigneeId) {
      ...TicketFields
    }
  }
`);
export const SetRoutingPoolDoc = graphql(`
  mutation SetRoutingPool($agentIds: [ID!]!) {
    setRoutingPool(agentIds: $agentIds) {
      agents {
        id
        name
        roleKey
        team
      }
    }
  }
`);
export const SubmitCsatDoc = graphql(`
  mutation SubmitCsat($token: String!, $score: Int!, $comment: String) {
    submitCsat(token: $token, score: $score, comment: $comment)
  }
`);
