import { graphql } from '@/generated/gql';
import type { ChangePasswordInput, SignInInput } from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

// One fragment for every call that moves the session, so each step returns the same shape.
export const AuthStateFields = graphql(`
  fragment AuthStateFields on AuthState {
    stage
    me {
      id
      email
      name {
        given
        middle
        family
        suffix
        display
      }
      roleKey
      roleLabel
      permissions
      lastSignInAt
    }
  }
`);

const AuthStateDoc = graphql(`
  query AuthState {
    authState {
      ...AuthStateFields
    }
  }
`);
const SignInDoc = graphql(`
  mutation SignIn($input: SignInInput!) {
    signIn(input: $input) {
      ...AuthStateFields
    }
  }
`);
const SetNewPasswordDoc = graphql(`
  mutation SetNewPassword($newPassword: String!) {
    setNewPassword(newPassword: $newPassword) {
      ...AuthStateFields
    }
  }
`);
const BeginTotpEnrolmentDoc = graphql(`
  mutation BeginTotpEnrolment {
    beginTotpEnrolment {
      qrDataUrl
      otpauthUrl
      secret
    }
  }
`);
const ConfirmTotpEnrolmentDoc = graphql(`
  mutation ConfirmTotpEnrolment($code: String!) {
    confirmTotpEnrolment(code: $code) {
      ...AuthStateFields
    }
  }
`);
const VerifyTotpDoc = graphql(`
  mutation VerifyTotp($code: String!) {
    verifyTotp(code: $code) {
      ...AuthStateFields
    }
  }
`);
const ChangePasswordDoc = graphql(`
  mutation ChangePassword($input: ChangePasswordInput!) {
    changePassword(input: $input)
  }
`);
const SignOutDoc = graphql(`
  mutation SignOut {
    signOut
  }
`);
const SignOutEverywhereDoc = graphql(`
  mutation SignOutEverywhere {
    signOutEverywhere
  }
`);

export const fetchAuthState = () => gql(AuthStateDoc).then((d) => d.authState);
export const signIn = (input: SignInInput) => gql(SignInDoc, { input }).then((d) => d.signIn);
export const setNewPassword = (newPassword: string) =>
  gql(SetNewPasswordDoc, { newPassword }).then((d) => d.setNewPassword);
export const beginTotpEnrolment = () =>
  gql(BeginTotpEnrolmentDoc).then((d) => d.beginTotpEnrolment);
export const confirmTotpEnrolment = (code: string) =>
  gql(ConfirmTotpEnrolmentDoc, { code }).then((d) => d.confirmTotpEnrolment);
export const verifyTotp = (code: string) => gql(VerifyTotpDoc, { code }).then((d) => d.verifyTotp);
export const changePassword = (input: ChangePasswordInput) =>
  gql(ChangePasswordDoc, { input }).then((d) => d.changePassword);
export const signOut = () => gql(SignOutDoc).then((d) => d.signOut);
export const signOutEverywhere = () => gql(SignOutEverywhereDoc).then((d) => d.signOutEverywhere);
