import { graphql } from '@/generated/gql';

export const CreateAccountDoc = graphql(`
  mutation CreateAccount($input: CreateAccountInput!, $stepUpCode: String) {
    createAccount(input: $input, stepUpCode: $stepUpCode) {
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
export const ResetTotpDoc = graphql(`
  mutation ResetTotp($id: ID!, $reason: String!, $stepUpCode: String) {
    resetTotp(id: $id, reason: $reason, stepUpCode: $stepUpCode) {
      ...AccountFields
    }
  }
`);
export const ChangeAccountRoleDoc = graphql(`
  mutation ChangeAccountRole($id: ID!, $roleKey: RoleKey!, $team: String, $stepUpCode: String) {
    changeAccountRole(id: $id, roleKey: $roleKey, team: $team, stepUpCode: $stepUpCode) {
      ...AccountFields
    }
  }
`);
