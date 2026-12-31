import {
  CircleDot,
  Kanban,
  LifeBuoy,
  Mail,
  Megaphone,
  NotebookPen,
  Phone,
  SquareCheck,
  Users,
} from 'lucide-vue-next';
import type { Component } from 'vue';

import { addDays, manilaDateKey } from '@/lib/format/dates';

/** One timeline line, as the timeline query returns it. */
export interface TimelineItem {
  id: string;
  /** ISO instant. */
  at: string;
  kind: string;
  summary: string;
  actorName: string;
}

export interface TimelineDay {
  key: string;
  label: string;
  items: TimelineItem[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Entries grouped by Manila business day, newest first: "Today", "Yesterday", "30 Dec". */
export function groupByDay(items: readonly TimelineItem[], now: Date): TimelineDay[] {
  const today = manilaDateKey(now);
  const yesterday = addDays(today, -1);
  const sorted = [...items].sort((a, b) => b.at.localeCompare(a.at));
  const days: TimelineDay[] = [];
  for (const item of sorted) {
    const key = manilaDateKey(item.at);
    let day = days[days.length - 1];
    if (!day || day.key !== key) {
      const [y, m, d] = key.split('-').map(Number) as [number, number, number];
      const sameYear = key.slice(0, 4) === today.slice(0, 4);
      const label =
        key === today
          ? 'Today'
          : key === yesterday
            ? 'Yesterday'
            : `${d} ${MONTHS[m - 1]}${sameYear ? '' : ` ${y}`}`;
      day = { key, label, items: [] };
      days.push(day);
    }
    day.items.push(item);
  }
  return days;
}

/** The 16 px glyph of a timeline kind, by the record or activity it is about. */
export function glyphFor(kind: string): Component {
  const rules: [RegExp, Component][] = [
    [/CALL/, Phone],
    [/EMAIL|CSAT/, Mail],
    [/MEETING/, Users],
    [/NOTE/, NotebookPen],
    [/TASK/, SquareCheck],
    [/TICKET/, LifeBuoy],
    [/DEAL/, Kanban],
    [/CAMPAIGN|SEGMENT/, Megaphone],
  ];
  return rules.find(([pattern]) => pattern.test(kind))?.[1] ?? CircleDot;
}
