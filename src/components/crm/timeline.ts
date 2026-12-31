import { addDays, formatTime, manilaDateKey } from '@/lib/format/dates';

/** One timeline line, as the timeline query returns it. */
export interface TimelineItem {
  id: string;
  /** ISO instant: when it happened, or when it is due for a scheduled item. */
  at: string;
  kind: string;
  summary: string;
  actorName: string;
  /** An upcoming task or follow-up: listed first under "Upcoming" with an outlined tag. */
  scheduled?: boolean;
}

export interface TimelineDay {
  key: string;
  label: string;
  /** The Manila today group, drawn in cobalt. */
  today: boolean;
  /** The Upcoming group (scheduled items, soonest first). */
  upcoming: boolean;
  items: TimelineItem[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "30 Dec", or "1 Jun 2025" outside the current Manila year. */
function shortDate(key: string, today: string): string {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]}${key.slice(0, 4) === today.slice(0, 4) ? '' : ` ${y}`}`;
}

function dayLabel(key: string, today: string): string {
  if (key === today) return 'Today';
  if (key === addDays(today, -1)) return 'Yesterday';
  return shortDate(key, today);
}

/** The time column of a line: "11:20" for history, "Mon 4 Jan · 10:00" for a scheduled item. */
export function whenOf(item: TimelineItem, now: Date): string {
  const time = formatTime(item.at);
  if (!item.scheduled) return time;
  const key = manilaDateKey(item.at);
  const weekday = WEEKDAYS[new Date(`${key}T00:00:00Z`).getUTCDay()];
  return `${weekday} ${shortDate(key, manilaDateKey(now))} · ${time}`;
}

/**
 * Scheduled items first under "Upcoming" (soonest first), then history grouped by Manila
 * business day, newest first: "Today", "Yesterday", "30 Dec".
 */
export function groupByDay(items: readonly TimelineItem[], now: Date): TimelineDay[] {
  const today = manilaDateKey(now);
  const upcoming = items.filter((i) => i.scheduled).sort((a, b) => a.at.localeCompare(b.at));
  const history = items.filter((i) => !i.scheduled).sort((a, b) => b.at.localeCompare(a.at));
  const days: TimelineDay[] = upcoming.length
    ? [{ key: 'upcoming', label: 'Upcoming', today: false, upcoming: true, items: upcoming }]
    : [];
  for (const item of history) {
    const key = manilaDateKey(item.at);
    let day = days[days.length - 1];
    if (!day || day.key !== key) {
      day = { key, label: dayLabel(key, today), today: key === today, upcoming: false, items: [] };
      days.push(day);
    }
    day.items.push(item);
  }
  return days;
}

/**
 * The type tag of a timeline kind, by what it is about. Every label fits the 64 px tag at 11 px
 * uppercase (measured in Inter: "Company" is the widest at 60 px), so "Mailing", not "Campaign".
 */
export function tagFor(kind: string): string {
  const rules: [RegExp, string][] = [
    [/CALL/, 'Call'],
    [/EMAIL/, 'Email'],
    [/MEETING/, 'Meeting'],
    [/NOTE/, 'Note'],
    [/TASK/, 'Task'],
    [/CSAT/, 'CSAT'],
    [/TICKET/, 'Ticket'],
    [/DEAL/, 'Deal'],
    [/CAMPAIGN/, 'Mailing'],
    [/SEGMENT/, 'Segment'],
    [/CONTACT/, 'Contact'],
    [/COMPANY/, 'Company'],
    [/ACTIVITY/, 'Activity'],
  ];
  return rules.find(([pattern]) => pattern.test(kind))?.[1] ?? 'Update';
}
