import type { ActivityRow, LogActivityInput } from '../activities.api';
import { LIMITS } from './compose';

// The follow-up task offered after a call is logged or a task is completed: same links, the
// subject the server gives its own follow-ups ("Follow up: <subject>"), same assignee.

export function followUpSubject(subject: string): string {
  const text = subject.startsWith('Follow up: ') ? subject : `Follow up: ${subject}`;
  return text.length > LIMITS.subject ? `${text.slice(0, LIMITS.subject - 1)}…` : text;
}

/** Ids of the records an activity links (only the ones the caller may read come back). */
export function linkIdsOf(links: ActivityRow['links']): LogActivityInput['links'] {
  const out: LogActivityInput['links'] = {};
  if (links.contacts.length) out.contactIds = links.contacts.map((c) => c.id);
  if (links.company) out.companyId = links.company.id;
  if (links.deal) out.dealId = links.deal.id;
  if (links.ticket) out.ticketId = links.ticket.id;
  return out;
}

/** The logActivity input of the follow-up task of `source`, due on `dueOn`. */
export function followUpInput(source: ActivityRow, dueOn: string): LogActivityInput {
  const input: LogActivityInput = {
    kind: 'TASK',
    subject: followUpSubject(source.subject),
    links: linkIdsOf(source.links),
    dueOn,
  };
  if (source.kind === 'TASK' && source.assignee) input.assigneeId = source.assignee.id;
  return input;
}

/** The record name a row shows beside its subject: the first linked record. */
export function linkTitle(links: ActivityRow['links']): string {
  return (
    links.contacts[0]?.title ??
    links.company?.title ??
    links.deal?.title ??
    links.ticket?.title ??
    ''
  );
}

/** The page of the first linked record, as RecordRef (for a row link). */
export function firstLink(links: ActivityRow['links']) {
  return links.contacts[0] ?? links.deal ?? links.company ?? links.ticket ?? null;
}
