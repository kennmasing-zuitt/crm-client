// Documents only; contacts.api.ts sends them.
import { graphql } from '@/generated/gql';

export const CreateContactDoc = graphql(`
  mutation CreateContact($input: ContactInput!) {
    createContact(input: $input) {
      ...ContactFields
    }
  }
`);

export const UpdateContactDoc = graphql(`
  mutation UpdateContact($id: ID!, $expectedVersion: Int!, $input: ContactInput!) {
    updateContact(id: $id, expectedVersion: $expectedVersion, input: $input) {
      ...ContactFields
    }
  }
`);

export const ArchiveContactDoc = graphql(`
  mutation ArchiveContact($id: ID!, $expectedVersion: Int!) {
    archiveContact(id: $id, expectedVersion: $expectedVersion) {
      id
      archived
      version
    }
  }
`);
