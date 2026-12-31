// Times are shown in Asia/Manila (UTC+8, no daylight saving), whatever the browser is set to.
const OFFSET_MS = 8 * 60 * 60 * 1000;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n: number) => String(n).padStart(2, '0');

/** A Date whose UTC fields read as Manila wall-clock time. Date-only strings stay on that date. */
function wall(iso: string | Date): Date {
  if (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso))
    return new Date(`${iso}T00:00:00Z`);
  return new Date(new Date(iso).getTime() + OFFSET_MS);
}

/** `17 Nov 2026` */
export function fmtDate(iso: string | Date): string {
  const d = wall(iso);
  return `${pad(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
/** `Tue 17 Nov 2026` */
export function fmtDayDate(iso: string | Date): string {
  return `${DAYS[wall(iso).getUTCDay()]} ${fmtDate(iso)}`;
}
/** `09:40` */
export function fmtTime(iso: string | Date): string {
  const d = wall(iso);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
