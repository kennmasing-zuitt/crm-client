import type { RecordHit } from '@/components/crm';
import type { CreateDealInput, DealStage, UpdateDealInput } from '@/generated/gql/graphql';

import type { Deal } from '../deals.api';
import { centavosToInput, parsePesos } from './money';
import { LIMITS } from './stages';

// The Add deal / Edit deal form as plain data, checked with the contract's limits before it is
// sent (the server checks again and its messages show under the same fields).
/** Which small editor of a deal is open. */
export type Editor = 'edit' | 'followUp' | 'reassign' | null;

export interface DealForm {
  title: string;
  amount: string;
  company: RecordHit | null;
  contacts: RecordHit[];
  stage: DealStage;
  ownerId: string;
  expectedCloseOn: string;
}

export function emptyForm(): DealForm {
  return {
    title: '',
    amount: '',
    company: null,
    contacts: [],
    stage: 'LEAD',
    ownerId: '',
    expectedCloseOn: '',
  };
}

export function formOf(deal: Deal): DealForm {
  return {
    title: deal.title,
    amount: centavosToInput(deal.amount),
    company: deal.company
      ? { type: 'COMPANY', id: deal.company.id, title: deal.company.title }
      : { type: 'COMPANY', id: deal.companyId, title: 'Company' },
    contacts: deal.contacts.map((c) => ({ type: 'CONTACT', id: c.id, title: c.title })),
    stage: deal.stage,
    ownerId: deal.owner.id,
    expectedCloseOn: deal.expectedCloseOn ?? '',
  };
}

export type FormErrors = Partial<
  Record<'title' | 'amount' | 'companyId' | 'contactIds' | 'expectedCloseOn', string>
>;

export function checkForm(form: DealForm): FormErrors {
  const errors: FormErrors = {};
  const title = form.title.trim();
  if (!title) errors.title = 'Enter a title.';
  else if (title.length > LIMITS.title) errors.title = `Use ${LIMITS.title} characters or fewer.`;
  const amount = parsePesos(form.amount);
  if (amount === null) errors.amount = 'Enter an amount in pesos, up to two decimals.';
  else if (amount > LIMITS.amount) errors.amount = 'Amount is too large.';
  if (!form.company) errors.companyId = 'Choose a company.';
  if (form.contacts.length > LIMITS.contacts)
    errors.contactIds = `Link ${LIMITS.contacts} contacts or fewer.`;
  if (form.expectedCloseOn && !/^\d{4}-\d{2}-\d{2}$/.test(form.expectedCloseOn))
    errors.expectedCloseOn = 'Enter a date.';
  return errors;
}

export function updateInput(form: DealForm): UpdateDealInput {
  return {
    title: form.title.trim().normalize('NFC'),
    amount: parsePesos(form.amount) ?? 0,
    companyId: form.company?.id ?? '',
    contactIds: form.contacts.map((c) => c.id),
    expectedCloseOn: form.expectedCloseOn || null,
  };
}

export function createInput(form: DealForm): CreateDealInput {
  return {
    ...updateInput(form),
    stage: form.stage,
    ...(form.ownerId ? { ownerId: form.ownerId } : {}),
  };
}
