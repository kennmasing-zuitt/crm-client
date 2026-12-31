import { graphql } from '@/generated/gql';

export const CreateAccountDoc = graphql(`
  mutation CreateAccount($input: CreateAccountInput!) {
    createAccount(input: $input) {
      account {
        ...AccountFields
      }
      temporaryPassword {
        value
        expiresAt
      }
    }
  }
`);
export const UpdateAccountDoc = graphql(`
  mutation UpdateAccount($id: ID!, $input: UpdateAccountInput!) {
    updateAccount(id: $id, input: $input) {
      ...AccountFields
    }
  }
`);
export const SetAccountStatusDoc = graphql(`
  mutation SetAccountStatus($id: ID!, $status: AccountStatus!, $reason: String!) {
    setAccountStatus(id: $id, status: $status, reason: $reason) {
      ...AccountFields
    }
  }
`);
export const IssueTemporaryPasswordDoc = graphql(`
  mutation IssueTemporaryPassword($id: ID!) {
    issueTemporaryPassword(id: $id) {
      value
      expiresAt
    }
  }
`);
export const UnlockAccountDoc = graphql(`
  mutation UnlockAccount($id: ID!) {
    unlockAccount(id: $id) {
      ...AccountFields
    }
  }
`);
export const ResetAuthenticatorDoc = graphql(`
  mutation ResetAuthenticator($id: ID!, $reason: String!) {
    resetAuthenticator(id: $id, reason: $reason) {
      ...AccountFields
    }
  }
`);
