// All times are shown in Asia/Manila whatever the browser's zone.
// Manila is UTC+08:00 with no DST, so converting a wall time needs no tz library.
export const MANILA = 'Asia/Manila';
const MANILA_OFFSET = '+08:00';

type Parts = Record<'weekday' | 'day' | 'month' | 'year' | 'hour' | 'minute', string>;

const instantParts = new Intl.DateTimeFormat('en-PH', {
  timeZone: MANILA,
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const keyParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: MANILA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function parts(value: string | Date): Parts | null {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return null;
  const out: Record<string, string> = {};
  for (const part of instantParts.formatToParts(date)) out[part.type] = part.value;
  return out as Parts;
}

/** "17 Nov 2026" */
export function formatDate(instant: string | Date | null | undefined): string {
  const p = instant ? parts(instant) : null;
  return p ? `${p.day} ${p.month} ${p.year}` : '';
}

/** "07:52" (24-hour) */
export function formatTime(instant: string | Date | null | undefined): string {
  const p = instant ? parts(instant) : null;
  return p ? `${p.hour}:${p.minute}` : '';
}

/** "17 Nov 2026, 07:52" */
export function formatDateTime(instant: string | Date | null | undefined): string {
  const p = instant ? parts(instant) : null;
  return p ? `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute}` : '';
}

/** "Tue 17 Nov 2026" */
export function formatDay(instant: string | Date | null | undefined): string {
  const p = instant ? parts(instant) : null;
  return p ? `${p.weekday} ${p.day} ${p.month} ${p.year}` : '';
}

/** A calendar date (GraphQL `Date`, "1984-03-09") -> "09 Mar 1984". Never shifted by a zone. */
export function formatDateOnly(date: string | null | undefined): string {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
  return formatDate(`${date}T12:00:00${MANILA_OFFSET}`);
}

/** The Manila calendar date of an instant, as "YYYY-MM-DD". */
export function manilaDateKey(instant: string | Date = new Date()): string {
  const date = typeof instant === 'string' ? new Date(instant) : instant;
  return Number.isNaN(date.getTime()) ? '' : keyParts.format(date);
}

/** Manila wall time ("2026-11-17", "08:00") -> UTC instant "2026-11-17T00:00:00.000Z". */
export function manilaInstant(date: string, time = '00:00'): string {
  return new Date(`${date}T${time}:00${MANILA_OFFSET}`).toISOString();
}

/** Adds whole days to a calendar date key. */
export function addDays(date: string, days: number): string {
  const at = new Date(`${date}T12:00:00Z`);
  at.setUTCDate(at.getUTCDate() + days);
  return at.toISOString().slice(0, 10);
}
