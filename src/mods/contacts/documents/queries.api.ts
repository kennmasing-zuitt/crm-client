// Documents only; contacts.api.ts sends them.
import { graphql } from '@/generated/gql';

export const ContactFields = graphql(`
  fragment ContactFields on Contact {
    id
    name {
      given
      middle
      family
      suffix
      display
    }
    email
    phone
    jobTitle
    companyId
    company {
      type
      id
      title
    }
    owner {
      id
      name
    }
    lifecycle
    source
    birthDate
    gender
    city
    province
    country
    tags
    masked
    lastActivityAt
    archived
    version
    createdAt
    updatedAt
  }
`);

export const ContactsDoc = graphql(`
  query Contacts($filter: ContactFilter, $sort: ContactSort, $cursor: String, $first: Int) {
    contacts(filter: $filter, sort: $sort, cursor: $cursor, first: $first) {
      total
      nextCursor
      items {
        ...ContactFields
      }
    }
  }
`);

export const ContactCountDoc = graphql(`
  query ContactCount($filter: ContactFilter) {
    contacts(filter: $filter, first: 1) {
      total
    }
  }
`);

export const ContactDoc = graphql(`
  query Contact($id: ID!) {
    contact(id: $id) {
      ...ContactFields
    }
  }
`);
