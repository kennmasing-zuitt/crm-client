import { manilaDateKey } from '@/lib/format/dates';
import type { FieldErrors } from '@/lib/forms/fieldErrors';

import { LIMITS, normalisePhone, parseTags, type ContactForm } from './form';

/** Field keys the dialog shows errors on (formMessage's `known`), as the server paths them. */
export const FIELD_KEYS = [
  'name.given',
  'name.middle',
  'name.family',
  'name.suffix',
  'email',
  'phone',
  'jobTitle',
  'companyId',
  'ownerId',
  'lifecycle',
  'source',
  'birthDate',
  'gender',
  'city',
  'province',
  'country',
  'tags',
];

/** The checks the browser can make before a round trip; the server repeats every one. */
export function checkForm(form: ContactForm, today = manilaDateKey()): FieldErrors {
  const out: FieldErrors = {};
  if (!form.given.trim()) out['name.given'] = 'Enter a given name.';
  if (!form.family.trim()) out['name.family'] = 'Enter a family name.';
  const email = form.email.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    out.email = 'Enter a valid email address.';
  const phone = normalisePhone(form.phone);
  if (phone && !/^\+[1-9]\d{6,14}$/.test(phone)) {
    out.phone = 'Enter the phone in international form, e.g. +639171234567.';
  }
  if (form.country.trim() && !/^[A-Za-z]{2}$/.test(form.country.trim())) {
    out.country = 'Enter a 2-letter country code.';
  }
  if (form.birthDate && (form.birthDate < '1900-01-01' || form.birthDate > today)) {
    out.birthDate = 'Enter a birth date between 1900 and today.';
  }
  const tags = parseTags(form.tags);
  if (tags.length > LIMITS.tags) out.tags = `Use at most ${LIMITS.tags} tags.`;
  else if (tags.some((tag) => tag.length > LIMITS.tag)) {
    out.tags = `Each tag is at most ${LIMITS.tag} characters.`;
  }
  return out;
}
