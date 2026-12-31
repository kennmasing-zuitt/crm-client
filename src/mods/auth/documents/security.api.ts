// Documents only; auth.api.ts sends them.
import { graphql } from '@/generated/gql';

export const SecuritySettingsFields = graphql(`
  fragment SecuritySettingsFields on SecuritySettings {
    idleMinutes
    lockoutThreshold
    lockoutMinutes
    version
    updatedAt
  }
`);
export const SecuritySettingsDoc = graphql(`
  query SecuritySettings {
    securitySettings {
      ...SecuritySettingsFields
    }
  }
`);
export const UpdateSecuritySettingsDoc = graphql(`
  mutation UpdateSecuritySettings(
    $input: SecuritySettingsInput!
    $expectedVersion: Int!
    $stepUpCode: String
  ) {
    updateSecuritySettings(
      input: $input
      expectedVersion: $expectedVersion
      stepUpCode: $stepUpCode
    ) {
      ...SecuritySettingsFields
    }
  }
`);
