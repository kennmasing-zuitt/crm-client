import type { RecordHit } from '@/components/crm/keys';
import type { ContactInput, ContactSource, Gender, Lifecycle } from '@/generated/schema';

import type { Contact } from '../contacts.api';
import { GENDER_LABEL, isLifecycle, SOURCE_LABEL } from './display';

/** Field limits from the ContactInput description in contacts.graphql. */
export const LIMITS = {
  name: 60,
  email: 254,
  phone: 16,
  jobTitle: 80,
  place: 60,
  country: 2,
  tags: 20,
  tag: 30,
  search: 60,
} as const;

/** The create/edit dialog's fields, all as strings the inputs bind to. */
export interface ContactForm {
  given: string;
  middle: string;
  family: string;
  suffix: string;
  email: string;
  phone: string;
  jobTitle: string;
  company: RecordHit | null;
  /** The linked company when the reader may not see it (`company` null): kept on save. */
  hiddenCompanyId: string | null;
  ownerId: string;
  lifecycle: Lifecycle;
  source: string;
  birthDate: string;
  gender: string;
  city: string;
  province: string;
  country: string;
  tags: string;
}

export const emptyForm = (company: RecordHit | null = null): ContactForm => ({
  given: '',
  middle: '',
  family: '',
  suffix: '',
  email: '',
  phone: '',
  jobTitle: '',
  company,
  hiddenCompanyId: null,
  ownerId: '',
  lifecycle: 'LEAD',
  source: '',
  birthDate: '',
  gender: '',
  city: '',
  province: '',
  country: 'PH',
  tags: '',
});

/** A masked contact (Support Admin, Viewer) is never edited: those roles cannot write contacts. */
export const formOf = (c: Contact): ContactForm => ({
  given: c.name.given,
  middle: c.name.middle ?? '',
  family: c.name.family,
  suffix: c.name.suffix ?? '',
  email: c.email ?? '',
  phone: c.phone ?? '',
  jobTitle: c.jobTitle ?? '',
  company: c.company ? { type: 'COMPANY', id: c.company.id, title: c.company.title } : null,
  hiddenCompanyId: c.company ? null : (c.companyId ?? null),
  ownerId: c.owner.id,
  lifecycle: c.lifecycle,
  source: c.source ?? '',
  birthDate: c.birthDate ?? '',
  gender: c.gender ?? '',
  city: c.city ?? '',
  province: c.province ?? '',
  country: c.country,
  tags: c.tags.join(', '),
});

const text = (value: string) => value.trim() || null;
const isSource = (v: string): v is ContactSource => v in SOURCE_LABEL;
const isGender = (v: string): v is Gender => v in GENDER_LABEL;

/** "a, b ,, a" -> ["a", "b"]: trimmed, empty parts dropped, first spelling kept. */
export function parseTags(value: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of value.split(',')) {
    const tag = raw.trim();
    if (tag && !seen.has(tag.toLowerCase())) {
      seen.add(tag.toLowerCase());
      out.push(tag);
    }
  }
  return out;
}

/** Spaces, dashes, dots and brackets are typing aids, not part of an E.164 number. */
export const normalisePhone = (value: string) => value.replace(/[\s\-.()]/g, '');

/** The whole form as ContactInput (update replaces every field, so every field is sent). */
export function toInput(form: ContactForm, sendOwner: boolean): ContactInput {
  const input: ContactInput = {
    name: {
      given: form.given.trim(),
      middle: text(form.middle),
      family: form.family.trim(),
      suffix: text(form.suffix),
    },
    email: text(form.email)?.toLowerCase() ?? null,
    phone: text(normalisePhone(form.phone)),
    jobTitle: text(form.jobTitle),
    companyId: form.company?.id ?? form.hiddenCompanyId,
    lifecycle: isLifecycle(form.lifecycle) ? form.lifecycle : 'LEAD',
    source: isSource(form.source) ? form.source : null,
    birthDate: text(form.birthDate),
    gender: isGender(form.gender) ? form.gender : null,
    city: text(form.city),
    province: text(form.province),
    country: text(form.country)?.toUpperCase() ?? 'PH',
    tags: parseTags(form.tags),
  };
  if (sendOwner && form.ownerId) input.ownerId = form.ownerId;
  return input;
}
