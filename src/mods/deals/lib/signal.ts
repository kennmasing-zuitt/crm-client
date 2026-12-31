import { manilaDateKey } from '@/lib/format/dates';

import type { Deal } from '../deals.api';

// The word at the end of a card's second line (SYNTHESIS 14, DESIGN.md pipeline board):
// "Overdue 2d", "Today", "Mon 11 Jan", "No activity" / "Stale 9d"; closed deals "Won 8 Oct".
export type SignalTone = 'danger' | 'today' | 'future' | 'waiting' | 'success' | 'closed';
export interface Signal {
  text: string;
  tone: SignalTone;
}

const DAY_MS = 86_400_000;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const utc = (key: string) => Date.parse(`${key}T00:00:00Z`);

/** Whole calendar days from `from` to `to` (date keys "YYYY-MM-DD"). */
export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / DAY_MS);
}

/** Dates within half a year of today read without the year. */
const NEAR_DAYS = 182;
const near = (key: string, today: string) => Math.abs(daysBetween(today, key)) <= NEAR_DAYS;

/** "Mon 11 Jan", with the year when it is more than half a year from `today`. */
export function shortDay(key: string, today: string): string {
  const at = new Date(utc(key));
  const text = `${DAYS[at.getUTCDay()]} ${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]}`;
  return near(key, today) ? text : `${text} ${at.getUTCFullYear()}`;
}

/** "8 Oct" for an instant, read in Manila; the year when it is more than half a year away. */
export function shortInstant(instant: string, today: string): string {
  const key = manilaDateKey(instant);
  if (!key) return '';
  const at = new Date(utc(key));
  const text = `${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]}`;
  return near(key, today) ? text : `${text} ${at.getUTCFullYear()}`;
}

type SignalDeal = Pick<Deal, 'stage' | 'closedAt' | 'stale' | 'lastActivityAt' | 'nextActivity'>;

/** The card's next-activity word and its tone, against `today` (a Manila date key). */
export function signalOf(deal: SignalDeal, today: string): Signal {
  if (deal.stage === 'WON' || deal.stage === 'LOST') {
    const word = deal.stage === 'WON' ? 'Won' : 'Lost';
    const when = deal.closedAt ? ` ${shortInstant(deal.closedAt, today)}` : '';
    return { text: `${word}${when}`, tone: deal.stage === 'WON' ? 'success' : 'closed' };
  }
  const { state, at } = deal.nextActivity;
  if (state === 'OVERDUE' && at) {
    return { text: `Overdue ${Math.max(1, daysBetween(at, today))}d`, tone: 'danger' };
  }
  if (state === 'TODAY') return { text: 'Today', tone: 'today' };
  if (state === 'FUTURE' && at) return { text: shortDay(at, today), tone: 'future' };
  if (deal.stale) {
    const idle = daysBetween(manilaDateKey(deal.lastActivityAt), today);
    return { text: `Stale ${Math.max(0, idle)}d`, tone: 'waiting' };
  }
  return { text: 'No activity', tone: 'waiting' };
}

/** "AR" from "Antonio Reyes"; one letter for a one-word name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const first = words[0]!.charAt(0);
  const last = words.length > 1 ? words[words.length - 1]!.charAt(0) : '';
  return `${first}${last}`.toUpperCase();
}
