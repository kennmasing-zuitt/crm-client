// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';

import type { PanelEntry } from '@/lib/registry/types';

import { CRM, type CrmProvides } from './keys';
import RecordPanels from './RecordPanels.vue';
import { groupByDay } from './timeline';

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
    kind: 'ACTIVITY_NOTE_ADDED',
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
