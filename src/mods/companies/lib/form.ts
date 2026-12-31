import type { CompanyInput } from '@/generated/schema';
import type { FieldErrors } from '@/lib/forms/fieldErrors';

import type { Company } from '../companies.api';
import { isIndustry, isSize } from './display';

/** Field limits from the CompanyInput description in companies.graphql. */
export const LIMITS = { name: 120, domain: 253, place: 60, phone: 16, search: 60 } as const;

export interface CompanyForm {
  name: string;
  domain: string;
  industry: string;
  size: string;
  city: string;
  province: string;
  phone: string;
  ownerId: string;
}

export const emptyForm = (): CompanyForm => ({
  name: '',
  domain: '',
  industry: '',
  size: '',
  city: '',
  province: '',
  phone: '',
  ownerId: '',
});

export const formOf = (c: Company): CompanyForm => ({
  name: c.name,
  domain: c.domain ?? '',
  industry: c.industry ?? '',
  size: c.size ?? '',
  city: c.city ?? '',
  province: c.province ?? '',
  phone: c.phone ?? '',
  ownerId: c.owner.id,
});

export const FIELD_KEYS = [
  'name',
  'domain',
  'industry',
  'size',
  'city',
  'province',
  'phone',
  'ownerId',
];

const text = (value: string) => value.trim() || null;

/** Spaces, dashes, dots and brackets are typing aids, not part of an E.164 number. */
export const normalisePhone = (value: string) => value.replace(/[\s\-.()]/g, '');

/** "https://www.Ayala.com.ph/about" -> "www.ayala.com.ph": the contract stores a bare host. */
export function bareHost(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/[/?#].*$/, '');
}

export function toInput(form: CompanyForm, sendOwner: boolean): CompanyInput {
  const input: CompanyInput = {
    name: form.name.trim(),
    domain: text(bareHost(form.domain)),
    industry: isIndustry(form.industry) ? form.industry : null,
    size: isSize(form.size) ? form.size : null,
    city: text(form.city),
    province: text(form.province),
    phone: text(normalisePhone(form.phone)),
  };
  if (sendOwner && form.ownerId) input.ownerId = form.ownerId;
  return input;
}

/** The checks the browser can make before a round trip; the server repeats every one. */
export function checkForm(form: CompanyForm): FieldErrors {
  const out: FieldErrors = {};
  if (!form.name.trim()) out.name = 'Enter the company name.';
  const host = bareHost(form.domain);
  if (host && !/^(?=.{1,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(host)) {
    out.domain = 'Enter a domain such as ayalaland.com.ph.';
  }
  const phone = normalisePhone(form.phone);
  if (phone && !/^\+[1-9]\d{6,14}$/.test(phone)) {
    out.phone = 'Enter the phone in international form, e.g. +6328123456.';
  }
  return out;
}
