import { addDays, manilaDateKey } from '@/lib/format/dates';

// Words for the My day rows: due, stale, SLA and follow-up states, from Manila dates.

const DAY_MS = 86_400_000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type Tone = 'danger' | 'waiting' | 'neutral';
export interface StateWord {
  text: string;
  tone: Tone;
}

/** Whole calendar days from `from` to `to` (both YYYY-MM-DD). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

const WHOLE = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 0 });
const CENTS = new Intl.NumberFormat('en-PH', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Integer centavos as pesos: "₱1,118,000", or "₱1,118,000.50" when there are centavos. */
export function peso(centavos: number): string {
  return `₱${centavos % 100 === 0 ? WHOLE.format(centavos / 100) : CENTS.format(centavos / 100)}`;
}

/** "Mon 4 Jan" for a calendar date. */
export function shortDay(date: string): string {
  const at = new Date(`${date}T00:00:00Z`);
  return `${WEEKDAYS[at.getUTCDay()]} ${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]}`;
}

/** "2h 18m", "35m", "3d 4h" for a span in milliseconds (never negative). */
export function span(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const rest = minutes % 60;
  if (days > 0) return hours ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return rest ? `${hours}h ${rest}m` : `${hours}h`;
  return `${rest}m`;
}

/** A due date against Manila today: "Overdue 2d", "Today", or "Mon 4 Jan". */
export function dueWord(dueOn: string, now: Date): StateWord {
  const late = daysBetween(dueOn, manilaDateKey(now));
  if (late > 0) return { text: `Overdue ${late}d`, tone: 'danger' };
  if (late === 0) return { text: 'Today', tone: 'neutral' };
  return { text: shortDay(dueOn), tone: 'neutral' };
}

/** Days since the last activity of a stale deal: "Stale 14d". */
export function staleWord(lastActivityAt: string, now: Date): StateWord {
  const days = Math.max(0, daysBetween(manilaDateKey(lastActivityAt), manilaDateKey(now)));
  return { text: `Stale ${days}d`, tone: 'waiting' };
}

/** First-response SLA: "Breached 2h 18m" (danger) or "Due in 1h 12m" (waiting). */
export function slaWord(
  ticket: { slaState: string; firstResponseDueAt: string },
  now: Date,
): StateWord {
  const left = Date.parse(ticket.firstResponseDueAt) - now.getTime();
  if (ticket.slaState === 'BREACHED' || left <= 0) {
    return { text: `Breached ${span(-left)}`, tone: 'danger' };
  }
  return { text: `Due in ${span(left)}`, tone: 'waiting' };
}

/** The next weekday after `date` (Saturday and Sunday skipped). */
export function nextBusinessDay(date: string): string {
  let next = addDays(date, 1);
  while ([0, 6].includes(new Date(`${next}T00:00:00Z`).getUTCDay())) next = addDays(next, 1);
  return next;
}

/** The follow-up dates offered after a call or a completed task: next business day, +3, +7. */
export function followUpChoices(now: Date): string[] {
  const today = manilaDateKey(now);
  const first = nextBusinessDay(today);
  const third = nextBusinessDay(nextBusinessDay(first));
  return [first, third, addDays(today, 7)];
}
