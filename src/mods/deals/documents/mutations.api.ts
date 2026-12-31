// Documents only; deals.api.ts sends them.
import { graphql } from '@/generated/gql';

export const CreateDealDoc = graphql(`
  mutation CreateDeal($input: CreateDealInput!) {
    createDeal(input: $input) {
      ...DealFields
    }
  }
`);

export const UpdateDealDoc = graphql(`
  mutation UpdateDeal($id: ID!, $expectedVersion: Int!, $input: UpdateDealInput!) {
    updateDeal(id: $id, expectedVersion: $expectedVersion, input: $input) {
      ...DealFields
    }
  }
`);

export const MoveDealDoc = graphql(`
  mutation MoveDeal(
    $id: ID!
    $stage: DealStage!
    $beforeId: ID
    $expectedVersion: Int!
    $lostReason: LostReason
    $lostNote: String
    $closedOn: Date
  ) {
    moveDeal(
      id: $id
      stage: $stage
      beforeId: $beforeId
      expectedVersion: $expectedVersion
      lostReason: $lostReason
      lostNote: $lostNote
      closedOn: $closedOn
    ) {
      ...DealFields
    }
  }
`);

export const SetFollowUpDoc = graphql(`
  mutation SetFollowUp($id: ID!, $on: Date!, $note: String) {
    setFollowUp(id: $id, on: $on, note: $note) {
      ...DealFields
    }
  }
`);

export const ClearFollowUpDoc = graphql(`
  mutation ClearFollowUp($id: ID!) {
    clearFollowUp(id: $id) {
      ...DealFields
    }
  }
`);

export const ReassignDealDoc = graphql(`
  mutation ReassignDeal($id: ID!, $ownerId: ID!) {
    reassignDeal(id: $id, ownerId: $ownerId) {
      ...DealFields
    }
  }
`);
