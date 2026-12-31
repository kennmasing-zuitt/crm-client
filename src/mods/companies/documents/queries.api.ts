// Documents only; companies.api.ts sends them.
import { graphql } from '@/generated/gql';

export const CompanyFields = graphql(`
  fragment CompanyFields on Company {
    id
    name
    domain
    industry
    size
    city
    province
    phone
    owner {
      id
      name
    }
    lastActivityAt
    archived
    version
    createdAt
    updatedAt
  }
`);

export const CompaniesDoc = graphql(`
  query Companies($filter: CompanyFilter, $sort: CompanySort, $cursor: String, $first: Int) {
    companies(filter: $filter, sort: $sort, cursor: $cursor, first: $first) {
      total
      nextCursor
      items {
        ...CompanyFields
      }
    }
  }
`);

export const CompanyCountDoc = graphql(`
  query CompanyCount($filter: CompanyFilter) {
    companies(filter: $filter, first: 1) {
      total
    }
  }
`);

export const CompanyDoc = graphql(`
  query Company($id: ID!) {
    company(id: $id) {
      ...CompanyFields
    }
  }
`);
