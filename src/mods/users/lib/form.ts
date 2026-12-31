import type { CreateAccountInput, RoleKey, UpdateAccountInput } from '@/generated/gql/graphql';

import type { Account } from '../users.api';

/** The text fields shared by the create page and the edit drawer. */
export interface AccountForm {
  given: string;
  middle: string;
  family: string;
  suffix: string;
  email: string;
  /** Sales Manager and Sales Rep only; the server refuses it for every other role. */
  team: string;
}

export const emptyForm = (): AccountForm => ({
  given: '',
  middle: '',
  family: '',
  suffix: '',
  email: '',
  team: '',
});

export const formOf = (account: Account): AccountForm => ({
  given: account.name.given,
  middle: account.name.middle ?? '',
  family: account.name.family,
  suffix: account.name.suffix ?? '',
  email: account.email,
  team: account.team ?? '',
});

/** Field-error keys the shared fields can show (formMessage's `known`). */
export const FIELD_KEYS = [
  'name.given',
  'name.middle',
  'name.family',
  'name.suffix',
  'email',
  'team',
];

const nameOf = (form: AccountForm) => ({
  given: form.given,
  middle: form.middle || null,
  family: form.family,
  suffix: form.suffix || null,
});

/** `withTeam`: the role has a team (roles/public roleHasTeam); the team is sent only then. */
export function toCreateInput(
  form: AccountForm,
  roleKey: RoleKey,
  withTeam: boolean,
): CreateAccountInput {
  const input: CreateAccountInput = { email: form.email, name: nameOf(form), roleKey };
  if (withTeam) input.team = form.team.trim();
  return input;
}

export function toUpdateInput(form: AccountForm, withTeam: boolean): UpdateAccountInput {
  const input: UpdateAccountInput = { email: form.email, name: nameOf(form) };
  if (withTeam) input.team = form.team.trim();
  return input;
}
