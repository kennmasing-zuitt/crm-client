import type {
  AccountFieldsFragment,
  AccountFilter,
  AccountStatus,
  CreateAccountInput,
  UpdateAccountInput,
} from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

import {
  CreateAccountDoc,
  UpdateAccountDoc,
  SetAccountStatusDoc,
  IssueTemporaryPasswordDoc,
  UnlockAccountDoc,
  ResetAuthenticatorDoc,
} from './documents/mutations.api';
import { AccountsDoc, AccountDoc } from './documents/queries.api';

export type Account = AccountFieldsFragment;

export interface AccountsArgs {
  filter: AccountFilter;
  page: number;
  pageSize: number;
}
export const fetchAccounts = (args: AccountsArgs) => gql(AccountsDoc, args).then((d) => d.accounts);
export const fetchAccount = (id: string) => gql(AccountDoc, { id }).then((d) => d.account);
export const createAccount = (input: CreateAccountInput) =>
  gql(CreateAccountDoc, { input }).then((d) => d.createAccount);
export const updateAccount = (id: string, input: UpdateAccountInput) =>
  gql(UpdateAccountDoc, { id, input }).then((d) => d.updateAccount);
export const setAccountStatus = (id: string, status: AccountStatus, reason: string) =>
  gql(SetAccountStatusDoc, { id, status, reason }).then((d) => d.setAccountStatus);
export const issueTemporaryPassword = (id: string) =>
  gql(IssueTemporaryPasswordDoc, { id }).then((d) => d.issueTemporaryPassword);
export const unlockAccount = (id: string) =>
  gql(UnlockAccountDoc, { id }).then((d) => d.unlockAccount);
export const resetAuthenticator = (id: string, reason: string) =>
  gql(ResetAuthenticatorDoc, { id, reason }).then((d) => d.resetAuthenticator);
