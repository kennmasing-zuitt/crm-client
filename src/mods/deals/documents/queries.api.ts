// Documents only; deals.api.ts sends them.
import { graphql } from '@/generated/gql';

export const DealFields = graphql(`
  fragment DealFields on Deal {
    id
    title
    amount
    stage
    probability
    weighted
    companyId
    company {
      type
      id
      title
    }
    contactIds
    contacts {
      type
      id
      title
    }
    owner {
      id
      name
    }
    expectedCloseOn
    closedAt
    lostReason
    lostNote
    followUpOn
    followUpNote
    followUpDue
    stale
    nextActivity {
      state
      at
    }
    lastActivityAt
    stageChangedAt
    position
    version
    createdAt
    updatedAt
  }
`);

export const PipelineDoc = graphql(`
  query Pipeline($scope: PipelineScope) {
    pipeline(scope: $scope) {
      scope
      columns {
        stage
        probability
        count
        total
        weighted
        deals {
          ...DealFields
        }
      }
      closed {
        stage
        probability
        count
        total
        weighted
        deals {
          ...DealFields
        }
      }
    }
  }
`);

export const DealDoc = graphql(`
  query Deal($id: ID!) {
    deal(id: $id) {
      ...DealFields
    }
  }
`);

export const DealsDoc = graphql(`
  query Deals($filter: DealFilter, $cursor: String, $first: Int) {
    deals(filter: $filter, cursor: $cursor, first: $first) {
      total
      nextCursor
      items {
        ...DealFields
      }
    }
  }
`);
