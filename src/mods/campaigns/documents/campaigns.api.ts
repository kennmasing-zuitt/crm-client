// Documents only; campaigns.api.ts sends them.
import { graphql } from '@/generated/gql';

export const CampaignFields = graphql(`
  fragment CampaignFields on Campaign {
    id
    name
    segmentId
    segmentName
    subject
    bodyText
    status
    recipientCount
    queuedAt
    version
    createdAt
    updatedAt
  }
`);
export const CampaignsDoc = graphql(`
  query Campaigns {
    campaigns {
      ...CampaignFields
    }
  }
`);
export const CampaignDoc = graphql(`
  query Campaign($id: ID!) {
    campaign(id: $id) {
      ...CampaignFields
    }
  }
`);
export const CreateCampaignDoc = graphql(`
  mutation CreateCampaign($input: CampaignInput!) {
    createCampaign(input: $input) {
      ...CampaignFields
    }
  }
`);
export const UpdateCampaignDoc = graphql(`
  mutation UpdateCampaign($id: ID!, $expectedVersion: Int!, $input: CampaignInput!) {
    updateCampaign(id: $id, expectedVersion: $expectedVersion, input: $input) {
      ...CampaignFields
    }
  }
`);
export const SendCampaignDoc = graphql(`
  mutation SendCampaign($id: ID!, $expectedVersion: Int!) {
    sendCampaign(id: $id, expectedVersion: $expectedVersion) {
      ...CampaignFields
    }
  }
`);
