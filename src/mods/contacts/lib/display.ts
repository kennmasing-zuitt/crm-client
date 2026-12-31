import type { ContactSource, Gender, Lifecycle } from '@/generated/schema';

export type Tone = 'neutral' | 'success' | 'waiting' | 'danger' | 'closed';

export const LIFECYCLES: readonly Lifecycle[] = ['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED'];
export const LIFECYCLE_LABEL: Record<Lifecycle, string> = {
  LEAD: 'Lead',
  PROSPECT: 'Prospect',
  CUSTOMER: 'Customer',
  CHURNED: 'Churned',
};
/** Status = word + colour: customer is the won state, churned is closed, the rest are neutral. */
export const LIFECYCLE_TONE: Record<Lifecycle, Tone> = {
  LEAD: 'neutral',
  PROSPECT: 'neutral',
  CUSTOMER: 'success',
  CHURNED: 'closed',
};

export const SOURCE_LABEL: Record<ContactSource, string> = {
  WEB: 'Web',
  REFERRAL: 'Referral',
  EVENT: 'Event',
  OUTBOUND: 'Outbound',
  OTHER: 'Other',
};

export const GENDER_LABEL: Record<Gender, string> = {
  FEMALE: 'Female',
  MALE: 'Male',
  OTHER: 'Other',
  UNDISCLOSED: 'Undisclosed',
};

const options = <K extends string>(labels: Record<K, string>) =>
  (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));

export const LIFECYCLE_OPTIONS = LIFECYCLES.map((value) => ({
  value,
  label: LIFECYCLE_LABEL[value],
}));
export const SOURCE_OPTIONS = options(SOURCE_LABEL);
export const GENDER_OPTIONS = options(GENDER_LABEL);

export const isLifecycle = (value: unknown): value is Lifecycle =>
  typeof value === 'string' && (LIFECYCLES as readonly string[]).includes(value);
