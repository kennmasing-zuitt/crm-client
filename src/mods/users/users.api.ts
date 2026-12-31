import type {
  AccountFieldsFragment,
  AccountFilter,
  AccountStatus,
  CreateAccountInput,
  RoleKey,
  UpdateAccountInput,
} from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

import {
  CreateAccountDoc,
  UpdateAccountDoc,
  SetAccountStatusDoc,
  IssueTemporaryPasswordDoc,
  UnlockAccountDoc,
  ResetTotpDoc,
  ChangeAccountRoleDoc,
} from './documents/mutations.api';
import { AccountsDoc, AccountDoc, AssignableOwnersDoc } from './documents/queries.api';

export type Account = AccountFieldsFragment;

export interface AccountsArgs {
  filter: AccountFilter;
  page: number;
  pageSize: number;
}
export const fetchAccounts = (args: AccountsArgs) => gql(AccountsDoc, args).then((d) => d.accounts);
export const fetchAccount = (id: string) => gql(AccountDoc, { id }).then((d) => d.account);
// Step-up (graft 4): `stepUpCode` is a fresh authenticator code. Without it the server answers
// STEP_UP_REQUIRED when an admin-kind role is involved; the page then asks for one and retries.
export const createAccount = (input: CreateAccountInput, stepUpCode?: string) =>
  gql(CreateAccountDoc, { input, stepUpCode }).then((d) => d.createAccount);
export const updateAccount = (id: string, input: UpdateAccountInput) =>
  gql(UpdateAccountDoc, { id, input }).then((d) => d.updateAccount);
export const setAccountStatus = (id: string, status: AccountStatus, reason: string) =>
  gql(SetAccountStatusDoc, { id, status, reason }).then((d) => d.setAccountStatus);
export const issueTemporaryPassword = (id: string) =>
  gql(IssueTemporaryPasswordDoc, { id }).then((d) => d.issueTemporaryPassword);
export const unlockAccount = (id: string) =>
  gql(UnlockAccountDoc, { id }).then((d) => d.unlockAccount);
export const resetTotp = (id: string, reason: string, stepUpCode?: string) =>
  gql(ResetTotpDoc, { id, reason, stepUpCode }).then((d) => d.resetTotp);
export const changeAccountRole = (
  id: string,
  roleKey: RoleKey,
  team: string | null,
  stepUpCode?: string,
) => gql(ChangeAccountRoleDoc, { id, roleKey, team, stepUpCode }).then((d) => d.changeAccountRole);
/** Active Sales Managers and Reps a record may be given to, under the caller's deals:reassign. */
export const fetchAssignableOwners = () => gql(AssignableOwnersDoc).then((d) => d.assignableOwners);
