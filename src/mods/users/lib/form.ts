import type { CreateAccountInput, RoleKey, UpdateAccountInput } from '@/generated/gql/graphql';

import type { Account } from '../users.api';

/** The text fields shared by the create page and the edit drawer. */
export interface AccountForm {
  given: string;
  middle: string;
  family: string;
  suffix: string;
  email: string;
}

export const emptyForm = (): AccountForm => ({
  given: '',
  middle: '',
  family: '',
  suffix: '',
  email: '',
});

export const formOf = (account: Account): AccountForm => ({
  given: account.name.given,
  middle: account.name.middle ?? '',
  family: account.name.family,
  suffix: account.name.suffix ?? '',
  email: account.email,
});

/** Field-error keys the shared fields can show (formMessage's `known`). */
export const FIELD_KEYS = ['name.given', 'name.middle', 'name.family', 'name.suffix', 'email'];

const nameOf = (form: AccountForm) => ({
  given: form.given,
  middle: form.middle || null,
  family: form.family,
  suffix: form.suffix || null,
});

export function toCreateInput(form: AccountForm, roleKey: RoleKey): CreateAccountInput {
  return { email: form.email, name: nameOf(form), roleKey };
}

export function toUpdateInput(form: AccountForm): UpdateAccountInput {
  return { email: form.email, name: nameOf(form) };
}
