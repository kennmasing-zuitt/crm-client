// Documents only; segments.api.ts sends them.
import { graphql } from '@/generated/gql';

export const SegmentFields = graphql(`
  fragment SegmentFields on Segment {
    id
    name
    rule {
      op
      conditions {
        field
        op
        value
        values
        days
      }
      groups {
        op
        conditions {
          field
          op
          value
          values
          days
        }
      }
    }
    owner {
      id
      name
    }
    lastCount
    lastEvaluatedAt
    version
    createdAt
    updatedAt
  }
`);
export const SegmentsDoc = graphql(`
  query Segments {
    segments {
      ...SegmentFields
    }
  }
`);
export const SegmentDoc = graphql(`
  query Segment($id: ID!) {
    segment(id: $id) {
      ...SegmentFields
    }
  }
`);
export const PreviewSegmentDoc = graphql(`
  query PreviewSegment($rule: SegmentRuleInput!) {
    previewSegment(rule: $rule) {
      count
      sample {
        type
        id
        title
      }
    }
  }
`);
export const CreateSegmentDoc = graphql(`
  mutation CreateSegment($input: SegmentInput!) {
    createSegment(input: $input) {
      ...SegmentFields
    }
  }
`);
export const UpdateSegmentDoc = graphql(`
  mutation UpdateSegment($id: ID!, $expectedVersion: Int!, $input: SegmentInput!) {
    updateSegment(id: $id, expectedVersion: $expectedVersion, input: $input) {
      ...SegmentFields
    }
  }
`);
export const DeleteSegmentDoc = graphql(`
  mutation DeleteSegment($id: ID!, $expectedVersion: Int!) {
    deleteSegment(id: $id, expectedVersion: $expectedVersion)
  }
`);
