// The browser clock for every page (LESSONS rule 18): the run's own Manila calendar date at a fixed
// 10:00 Manila, then running. Screens that show dates render the same at any time of day, and the
// specs pass on any day because they derive their dates from it. The server keeps its own time,
// so the browser and the seed agree on the date.
//
// E2E_FAKE_NOW (an ISO instant, e.g. 2027-01-02T07:20:00Z) runs the whole suite as if "now" were
// then: playwright.config.ts shifts every Node process it starts (runner workers, seed, server)
// by the same offset (scripts/e2e-clock-shift.mjs), and the browser date follows from that instant
// through browserNowFor, exactly as on a real day. Only shift forward: the browser's cookie jar
// keeps real time, so a past "now" would make fresh session cookies look expired.

import { addDays, manilaDateKey } from '../../src/lib/format/dates';

export { addDays };

const MANILA_TIME_OF_DAY = '10:00';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** The Manila calendar date of an instant, "YYYY-MM-DD". */
export const manilaDay = (instant: Date): string => manilaDateKey(instant);

/** The browser clock for a run that starts at `instant`: that Manila date at 10:00 Manila. */
export const browserNowFor = (instant: Date): Date =>
  new Date(`${manilaDay(instant)}T${MANILA_TIME_OF_DAY}:00+08:00`);

const at = (day: string) => new Date(`${day}T00:00:00Z`);

/** The next weekday after `day`. */
export function nextBusinessDay(day: string): string {
  let next = addDays(day, 1);
  while ([0, 6].includes(at(next).getUTCDay())) next = addDays(next, 1);
  return next;
}

/** "1 Jan" (closed-deal signal). */
export const dayMonth = (day: string): string =>
  `${at(day).getUTCDate()} ${MONTHS[at(day).getUTCMonth()]}`;

/** "Tue 5 Jan" (follow-up choices and task due dates). */
export const weekdayDayMonth = (day: string): string =>
  `${DAYS[at(day).getUTCDay()]} ${dayMonth(day)}`;

/** "02 Jan 2027" (form messages). */
export const dayMonthYear = (day: string): string =>
  `${day.slice(8, 10)} ${MONTHS[at(day).getUTCMonth()]} ${day.slice(0, 4)}`;
