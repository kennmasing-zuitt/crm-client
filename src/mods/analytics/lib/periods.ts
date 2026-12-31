// Calendar periods on Manila dates ('YYYY-MM-DD'), the same boundaries the server's forecast and
// trends use: MONTH and QUARTER are calendar months, WEEK is Monday to Sunday. Pure functions:
// the caller passes today (manilaDateKey()).
import { addDays } from '@/lib/format/dates';

export type PeriodKind = 'WEEK' | 'MONTH' | 'QUARTER';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

function ymd(date: string): [number, number, number] {
  const [y = 0, m = 1, d = 1] = date.split('-').map(Number);
  return [y, m, d];
}
/** Month index counted from year 0, so months can be added across years. */
const monthIndex = (y: number, m: number) => y * 12 + (m - 1);
const fromIndex = (index: number) => `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** 1 = Monday ... 7 = Sunday. */
function isoWeekday(date: string): number {
  const [y, m, d] = ymd(date);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7;
}

const span = (kind: PeriodKind) => (kind === 'QUARTER' ? 3 : 1);

/** First day of the period that contains `on`. */
export function periodStart(kind: PeriodKind, on: string): string {
  if (kind === 'WEEK') return addDays(on, 1 - isoWeekday(on));
  const [y, m] = ymd(on);
  const first = kind === 'QUARTER' ? m - ((m - 1) % 3) : m;
  return `${y}-${pad(first)}-01`;
}

/** Last day (inclusive) of the period that starts at `start`. */
export function periodEnd(kind: PeriodKind, start: string): string {
  if (kind === 'WEEK') return addDays(start, 6);
  const [y, m] = ymd(start);
  const [ly, lm] = ymd(`${fromIndex(monthIndex(y, m) + span(kind) - 1)}-01`);
  return `${ly}-${pad(lm)}-${pad(lastDay(ly, lm))}`;
}

/** Start of the period `offset` periods away from the one containing `on` (-1 = previous). */
export function shiftPeriod(kind: PeriodKind, on: string, offset: number): string {
  const start = periodStart(kind, on);
  if (kind === 'WEEK') return addDays(start, offset * 7);
  const [y, m] = ymd(start);
  return `${fromIndex(monthIndex(y, m) + offset * span(kind))}-01`;
}

/** Every calendar month of the period as 'YYYY-MM', in order. */
export function monthsOf(kind: 'MONTH' | 'QUARTER', start: string): string[] {
  const [y, m] = ymd(start);
  return Array.from({ length: span(kind) }, (_, i) => fromIndex(monthIndex(y, m) + i));
}

/** '2026-10' -> 'Oct 2026'. */
export function monthLabel(month: string): string {
  const [y, m] = ymd(`${month}-01`);
  return `${MONTHS[m - 1]} ${y}`;
}

/** '2026-10' -> 'Oct'. */
export function monthShort(month: string): string {
  return MONTHS[ymd(`${month}-01`)[1] - 1] ?? month;
}

/** '2026-12-28' -> '28 Dec'. */
export function dayLabel(date: string): string {
  const [, m, d] = ymd(date);
  return `${d} ${MONTHS[m - 1]}`;
}

/** The period's name: 'Q4 2026', 'Dec 2026' or 'Week of 28 Dec 2026'. */
export function periodLabel(kind: PeriodKind, start: string): string {
  const [y, m] = ymd(start);
  if (kind === 'QUARTER') return `Q${Math.floor((m - 1) / 3) + 1} ${y}`;
  if (kind === 'MONTH') return `${MONTHS[m - 1]} ${y}`;
  return `Week of ${dayLabel(start)} ${y}`;
}

/** The period's short name for comparisons: 'Q3', 'Nov', 'week of 21 Dec'. */
export function periodShort(kind: PeriodKind, start: string): string {
  if (kind === 'QUARTER') return periodLabel(kind, start).split(' ')[0] ?? start;
  if (kind === 'MONTH') return MONTHS[ymd(start)[1] - 1] ?? start;
  return `week of ${dayLabel(start)}`;
}

/** Choices for a period select: the next period, this one, then the four before (newest first). */
export function periodOptions(kind: PeriodKind, today: string): { value: string; label: string }[] {
  return [1, 0, -1, -2, -3, -4].map((offset) => {
    const start = shiftPeriod(kind, today, offset);
    return { value: start, label: periodLabel(kind, start) };
  });
}
