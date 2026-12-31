// Documents only; users.api.ts sends them.
import { graphql } from '@/generated/gql';

export const AccountFields = graphql(`
  fragment AccountFields on Account {
    id
    email
    roleKey
    roleLabel
    team
    status
    totpEnrolled
    mustChangePassword
    lockedUntil
    lastSignInAt
    createdAt
    name {
      given
      middle
      family
      suffix
      display
    }
  }
`);
export const AccountsDoc = graphql(`
  query Accounts($filter: AccountFilter, $page: Int, $pageSize: Int) {
    accounts(filter: $filter, page: $page, pageSize: $pageSize) {
      total
      page
      pageSize
      items {
        ...AccountFields
      }
    }
  }
`);
export const AccountDoc = graphql(`
  query Account($id: ID!) {
    account(id: $id) {
      ...AccountFields
    }
  }
`);
export const AssignableOwnersDoc = graphql(`
  query AssignableOwners {
    assignableOwners {
      id
      name
      team
    }
  }
`);
