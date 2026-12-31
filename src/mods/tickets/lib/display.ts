import type { SlaState, TicketPriority, TicketStatus } from '@/generated/gql/graphql';
import { formatDate, formatTime, manilaDateKey } from '@/lib/format/dates';

// Words and tones for ticket status, priority and SLA (status = word + colour, DESIGN.md).
export type Tone = 'neutral' | 'success' | 'waiting' | 'danger' | 'closed';

export const STATUS_LABEL: Record<TicketStatus, string> = {
  NEW: 'New',
  OPEN: 'Open',
  PENDING: 'Pending',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};
export const STATUSES = Object.keys(STATUS_LABEL) as TicketStatus[];
export const statusTone = (status: TicketStatus): Tone =>
  status === 'CLOSED' ? 'closed' : 'neutral';

export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  LOW: 'Low',
  NORMAL: 'Normal',
  HIGH: 'High',
  URGENT: 'Urgent',
};
export const PRIORITIES = Object.keys(PRIORITY_LABEL) as TicketPriority[];

export const SLA_LABEL: Record<SlaState, string> = {
  ON_TRACK: 'On track',
  AT_RISK: 'At risk',
  BREACHED: 'Breached',
  MET: 'Met',
};
export const SLA_STATES = Object.keys(SLA_LABEL) as SlaState[];
const SLA_TONE: Record<SlaState, Tone> = {
  ON_TRACK: 'neutral',
  AT_RISK: 'waiting',
  BREACHED: 'danger',
  MET: 'success',
};
export const slaTone = (state: SlaState): Tone => SLA_TONE[state];

/** Statuses a ticket may be set to from `status` with setTicketStatus (CLOSED uses closeTicket). */
export function nextStatuses(status: TicketStatus): TicketStatus[] {
  if (status === 'CLOSED') return [];
  return (['OPEN', 'PENDING', 'RESOLVED'] as TicketStatus[]).filter((s) => s !== status);
}

/**
 * A short Manila time: "Today 13:00", "29 Dec 13:00" in the current year, else "29 Dec 2025
 * 13:00". `now` is injectable for tests.
 */
export function whenShort(instant: string, now: Date = new Date()): string {
  const time = formatTime(instant);
  if (manilaDateKey(instant) === manilaDateKey(now)) return `Today ${time}`;
  const date = formatDate(instant);
  const sameYear = manilaDateKey(instant).slice(0, 4) === manilaDateKey(now).slice(0, 4);
  return `${sameYear ? date.replace(/ \d{4}$/, '') : date} ${time}`;
}

/** The SLA's second fact: due while waiting, responded once met, nothing once breached and answered. */
export function slaDetail(
  t: { slaState: SlaState; firstResponseDueAt: string; firstRespondedAt?: string | null },
  now: Date = new Date(),
): string {
  if (t.firstRespondedAt) return `Responded ${whenShort(t.firstRespondedAt, now)}`;
  return `Due ${whenShort(t.firstResponseDueAt, now)}`;
}
