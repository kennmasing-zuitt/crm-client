// Documents only; companies.api.ts sends them.
import { graphql } from '@/generated/gql';

export const CreateCompanyDoc = graphql(`
  mutation CreateCompany($input: CompanyInput!) {
    createCompany(input: $input) {
      ...CompanyFields
    }
  }
`);

export const UpdateCompanyDoc = graphql(`
  mutation UpdateCompany($id: ID!, $expectedVersion: Int!, $input: CompanyInput!) {
    updateCompany(id: $id, expectedVersion: $expectedVersion, input: $input) {
      ...CompanyFields
    }
  }
`);

export const ArchiveCompanyDoc = graphql(`
  mutation ArchiveCompany($id: ID!, $expectedVersion: Int!) {
    archiveCompany(id: $id, expectedVersion: $expectedVersion) {
      id
      archived
      version
    }
  }
`);
