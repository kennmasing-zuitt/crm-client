// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';

import type { PanelEntry } from '@/lib/registry/types';

import { CRM, type CrmProvides } from './keys';
import RecordPanels from './RecordPanels.vue';
import RecordTimelineList from './RecordTimelineList.vue';
import { groupByDay, tagFor, whenOf } from './timeline';

const panel = (id: string, over: Partial<PanelEntry>): PanelEntry => ({
  id,
  title: id,
  types: ['CONTACT'],
  requires: 'deals:read',
  order: 10,
  area: 'side',
  component: defineComponent({
    props: { record: { type: Object, required: true } },
    setup: (props) => () => h('p', `${id}:${(props.record as { id: string }).id}`),
  }),
  ...over,
});

function provided(held: string[], panels: PanelEntry[]): CrmProvides {
  return {
    can: (key) => held.includes(key),
    panels,
    searchRecords: async () => [],
    loadOwners: async () => [],
  };
}

describe('RecordPanels', () => {
  const panels = [
    panel('deals', {}),
    panel('tickets', { requires: 'tickets:read', order: 20 }),
    panel('log', { area: 'main', requires: 'activities:write' }),
    panel('company-only', { types: ['COMPANY'] }),
  ];

  it('shows the panels of the record type, area and permissions, passing the record', () => {
    const w = mount(RecordPanels, {
      props: { record: { type: 'CONTACT', id: 'c1' } },
      global: {
        provide: { [CRM as symbol]: provided(['deals:read', 'activities:write'], panels) },
      },
    });
    expect(w.findAll('[data-panel]').map((s) => s.attributes('data-panel'))).toEqual(['deals']);
    expect(w.text()).toBe('deals:c1');
  });

  it('main area holds the composer-style panels', () => {
    const w = mount(RecordPanels, {
      props: { record: { type: 'CONTACT', id: 'c1' }, area: 'main' },
      global: { provide: { [CRM as symbol]: provided(['activities:write'], panels) } },
    });
    expect(w.findAll('[data-panel]').map((s) => s.attributes('data-panel'))).toEqual(['log']);
  });
});

describe('groupByDay (Asia/Manila business days)', () => {
  const now = new Date('2026-12-31T06:30:00Z'); // 14:30 Manila, 31 Dec
  const item = (id: string, at: string) => ({
    id,
    at,
    kind: 'NOTE_LOGGED',
    summary: id,
    actorName: 'A',
  });

  it('groups newest first under Today, Yesterday, then the date', () => {
    const days = groupByDay(
      [
        item('a', '2026-12-29T01:00:00Z'),
        item('b', '2026-12-31T01:00:00Z'),
        item('c', '2026-12-30T08:00:00Z'),
      ],
      now,
    );
    expect(days.map((d) => [d.label, d.items.map((i) => i.id)])).toEqual([
      ['Today', ['b']],
      ['Yesterday', ['c']],
      ['29 Dec', ['a']],
    ]);
  });

  it('uses the Manila date, not the UTC date, at the midnight edge', () => {
    // 16:30 UTC on 30 Dec is 00:30 on 31 Dec in Manila: today, not yesterday.
    expect(groupByDay([item('x', '2026-12-30T16:30:00Z')], now)[0]?.label).toBe('Today');
    expect(groupByDay([item('y', '2025-06-01T02:00:00Z')], now)[0]?.label).toBe('1 Jun 2025');
  });
});

describe('timeline Upcoming group, tags and time column (DECISIONS 17)', () => {
  const now = new Date('2026-12-31T06:30:00Z'); // 14:30 Manila, Thu 31 Dec
  const entry = (id: string, at: string, kind: string, scheduled?: boolean) => ({
    id,
    at,
    kind,
    summary: id,
    actorName: 'Andrea Reyes',
    scheduled,
  });
  const items = [
    entry('done', '2026-12-31T02:20:00Z', 'EMAIL_LOGGED'),
    entry('later', '2027-01-06T06:00:00Z', 'MEETING_LOGGED', true),
    entry('soon', '2027-01-04T02:00:00Z', 'TASK_CREATED', true),
    entry('old', '2026-12-28T09:05:00Z', 'TASK_COMPLETED'),
  ];

  it('lists scheduled items first under Upcoming, soonest first; only today is flagged', () => {
    const days = groupByDay(items, now);
    expect(days.map((d) => [d.label, d.upcoming, d.today, d.items.map((i) => i.id)])).toEqual([
      ['Upcoming', true, false, ['soon', 'later']],
      ['Today', false, true, ['done']],
      ['28 Dec', false, false, ['old']],
    ]);
  });

  it('names each kind by what it is about', () => {
    const cases: [string, string][] = [
      ['CALL_LOGGED', 'Call'],
      ['EMAIL_LOGGED', 'Email'],
      ['MEETING_LOGGED', 'Meeting'],
      ['NOTE_LOGGED', 'Note'],
      ['TASK_COMPLETED', 'Task'],
      ['TICKET_CSAT_RECEIVED', 'CSAT'],
      ['TICKET_REPLIED', 'Ticket'],
      ['DEAL_FOLLOW_UP_SET', 'Deal'],
      ['CAMPAIGN_SENT', 'Mailing'],
      ['SEGMENT_CREATED', 'Segment'],
      ['CONTACT_COMPANY_CHANGED', 'Contact'],
      ['COMPANY_ARCHIVED', 'Company'],
      ['ACTIVITY_UPDATED', 'Activity'],
      ['SOMETHING_NEW', 'Update'],
    ];
    for (const [kind, tag] of cases) expect(tagFor(kind), kind).toBe(tag);
  });

  it('shows the Manila time for history and weekday, date and time for scheduled items', () => {
    expect(whenOf(items[0]!, now)).toBe('10:20');
    expect(whenOf(items[2]!, now)).toBe('Mon 4 Jan 2027 · 10:00');
    const sameYear = entry('s', '2026-12-31T15:30:00Z', 'TASK_CREATED', true);
    expect(whenOf(sameYear, now)).toBe('Thu 31 Dec · 23:30');
  });

  it('draws a type tag per line: outlined when scheduled, filled when done', () => {
    const w = mount(RecordTimelineList, { props: { items, now } });
    const tags = w.findAll('.l-tag');
    expect(tags.map((t) => [t.text(), t.classes()[1]])).toEqual([
      ['Task, scheduled', 'is-scheduled'],
      ['Meeting, scheduled', 'is-scheduled'],
      ['Email, done', 'is-done'],
      ['Task, done', 'is-done'],
    ]);
    const headers = w.findAll('.l-timeline-day');
    expect(headers.map((h) => h.text())).toEqual(['Upcoming2', 'Today1', '28 Dec1']);
    expect(headers[1]!.classes()).toContain('is-today');
    expect(w.findAll('.l-timeline-meta')[2]!.text()).toBe('10:20 · Andrea Reyes');
  });
});
