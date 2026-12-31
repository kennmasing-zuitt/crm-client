// Documents only; activities.api.ts sends them.
import { graphql } from '@/generated/gql';

export const ActivityFields = graphql(`
  fragment ActivityFields on Activity {
    id
    kind
    subject
    body
    occurredAt
    durationMin
    direction
    callOutcome
    dueOn
    doneAt
    assignee {
      id
      name
    }
    owner {
      id
      name
    }
    links {
      contacts {
        type
        id
        title
      }
      company {
        type
        id
        title
      }
      deal {
        type
        id
        title
      }
      ticket {
        type
        id
        title
      }
    }
    version
  }
`);

export const MyDayDoc = graphql(`
  query MyDay {
    myDay {
      tasksDue {
        ...ActivityFields
      }
      overdue {
        ...ActivityFields
      }
      staleDeals {
        id
        title
        amount
        stage
        company {
          type
          id
          title
        }
        lastActivityAt
      }
      followUps {
        id
        title
        stage
        company {
          type
          id
          title
        }
        followUpOn
        followUpNote
      }
      breachingTickets {
        id
        ref
        subject
        slaState
        firstResponseDueAt
        company {
          type
          id
          title
        }
        contact {
          type
          id
          title
        }
      }
    }
  }
`);

export const MyTasksDoc = graphql(`
  query MyTasks($open: Boolean, $cursor: String, $first: Int) {
    myTasks(open: $open, cursor: $cursor, first: $first) {
      items {
        ...ActivityFields
      }
      nextCursor
    }
  }
`);

export const LogActivityDoc = graphql(`
  mutation LogActivity($input: LogActivityInput!) {
    logActivity(input: $input) {
      ...ActivityFields
    }
  }
`);

export const CompleteTaskDoc = graphql(`
  mutation CompleteTask($id: ID!, $expectedVersion: Int!, $followUpOn: Date) {
    completeTask(id: $id, expectedVersion: $expectedVersion, followUpOn: $followUpOn) {
      ...ActivityFields
    }
  }
`);
// The My day nav count (DECISIONS 20): open tasks assigned to me, overdue or due today.
export const MyDueTaskCountDoc = graphql(`
  query MyDueTaskCount {
    myDay {
      overdue {
        id
      }
      tasksDue {
        id
      }
    }
  }
`);
