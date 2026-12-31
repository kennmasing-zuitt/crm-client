import type { AuditCategory, AuditFilter, AuditOutcome } from '@/generated/gql/graphql';
import { addDays, manilaInstant } from '@/lib/format/dates';

/** The filter bar's state: plain strings, '' = not set. Dates are Manila calendar days. */
export interface AuditFilterForm {
  from: string;
  to: string;
  category: '' | AuditCategory;
  actorId: string;
  outcome: '' | AuditOutcome;
}

export const emptyFilter = (): AuditFilterForm => ({
  from: '',
  to: '',
  category: '',
  actorId: '',
  outcome: '',
});

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Form -> AuditFilter. `from` is the start of its Manila day, `to` the last millisecond of its day. */
export function toAuditFilter(form: AuditFilterForm): AuditFilter {
  const filter: AuditFilter = {};
  if (DAY.test(form.from)) filter.from = manilaInstant(form.from);
  if (DAY.test(form.to)) {
    filter.to = new Date(Date.parse(manilaInstant(addDays(form.to, 1))) - 1).toISOString();
  }
  if (form.category) filter.category = form.category;
  if (form.actorId) filter.actorId = form.actorId;
  if (form.outcome) filter.outcome = form.outcome;
  return filter;
}

export const isFiltered = (form: AuditFilterForm): boolean =>
  Object.values(form).some((value) => value !== '');
