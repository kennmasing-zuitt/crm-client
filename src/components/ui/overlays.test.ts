// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';

import LDrawer from './LDrawer.vue';
import LPalette from './LPalette.vue';
import { flatRows, goToRows, groupRows } from './palette';

afterEach(() => {
  document.body.innerHTML = '';
});

const press = (target: EventTarget, key: string, extra: KeyboardEventInit = {}) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...extra }));

function drawer(index: number, open = true) {
  return mount(LDrawer, {
    attachTo: document.body,
    props: { open, title: 'POS rollout', position: { index, total: 3, label: 'Proposal' } },
    slots: { default: '<input aria-label="Note" />' },
  });
}

describe('LDrawer stepping header (n of N, J/K)', () => {
  it('reads "n of N in <label>" with previous and next', async () => {
    const w = drawer(1);
    await nextTick();
    const step = document.querySelector('.l-drawer-step')!;
    expect(step.querySelector('[aria-live]')!.textContent!.replace(/\s+/g, ' ')).toBe(
      '2 of 3 in Proposal',
    );
    const [prev, next] = ['Previous', 'Next'].map((name) =>
      document.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!,
    );
    expect(prev!.getAttribute('aria-keyshortcuts')).toBe('K');
    expect(next!.getAttribute('aria-keyshortcuts')).toBe('J');
    prev!.click();
    next!.click();
    expect(w.emitted('prev')).toHaveLength(1);
    expect(w.emitted('next')).toHaveLength(1);
    w.unmount();
  });

  it('J steps next and K previous from inside the drawer, never while typing', async () => {
    const w = drawer(1);
    await nextTick();
    const panel = document.querySelector('.l-drawer')!;
    press(panel, 'j');
    press(panel, 'K');
    expect(w.emitted('next')).toHaveLength(1);
    expect(w.emitted('prev')).toHaveLength(1);
    press(document.querySelector('input')!, 'j');
    press(panel, 'j', { metaKey: true });
    press(document.body, 'j');
    expect(w.emitted('next')).toHaveLength(1);
    w.unmount();
  });

  it('stops at either end: the edge button is aria-disabled and its key does nothing', async () => {
    const first = drawer(0);
    await nextTick();
    const prev = document.querySelector<HTMLButtonElement>('[aria-label="Previous"]')!;
    expect(prev.getAttribute('aria-disabled')).toBe('true');
    expect(prev.disabled).toBe(false);
    prev.click();
    press(document.querySelector('.l-drawer')!, 'k');
    expect(first.emitted('prev')).toBeUndefined();
    first.unmount();
    const last = drawer(2);
    await nextTick();
    press(document.querySelector('.l-drawer')!, 'j');
    expect(last.emitted('next')).toBeUndefined();
    last.unmount();
  });

  it('no position, no header and no keys; closed, nothing listens', async () => {
    const plain = mount(LDrawer, {
      attachTo: document.body,
      props: { open: true, title: 'Filters' },
    });
    await nextTick();
    expect(document.querySelector('.l-drawer-step')).toBeNull();
    press(document.querySelector('.l-drawer')!, 'j');
    expect(plain.emitted('next')).toBeUndefined();
    plain.unmount();
    const closed = drawer(1, false);
    press(document.body, 'j');
    expect(closed.emitted('next')).toBeUndefined();
    closed.unmount();
  });
});

describe('palette rows', () => {
  const hits = [
    { t: 'Contacts', id: 'c1' },
    { t: 'Deals', id: 'd1' },
    { t: 'Contacts', id: 'c2' },
  ];
  it('groups records by type in first-seen order, then lists "Go to" matches', () => {
    const groups = groupRows(
      hits,
      (h) => h.t,
      (h) => ({ id: h.id, label: h.id }),
    );
    expect(groups.map((g) => [g.label, g.rows.map((r) => r.id)])).toEqual([
      ['Contacts', ['c1', 'c2']],
      ['Deals', ['d1']],
    ]);
    const dests = [
      { to: '/today', label: 'My day', section: null },
      { to: '/segments', label: 'Segments', section: 'Marketing' },
    ];
    expect(goToRows(dests, '')).toHaveLength(2);
    expect(goToRows(dests, ' SEG ')).toEqual([
      { id: 'go:/segments', label: 'Segments', meta: 'Marketing' },
    ]);
    expect(flatRows(groups).map((r) => r.id)).toEqual(['c1', 'c2', 'd1']);
  });
});

describe('LPalette', () => {
  const groups = [
    { label: 'Contacts', rows: [{ id: 'c1', label: 'Maricel Dizon', meta: 'Lakbay Freight' }] },
    { label: 'Go to', rows: [{ id: 'go:/today', label: 'My day' }] },
  ];
  it('shows grouped rows, moves with arrows (wrapping) and opens with Enter', async () => {
    const w = mount(LPalette, { attachTo: document.body, props: { open: true, groups } });
    await nextTick();
    const input = document.querySelector<HTMLInputElement>('.l-palette-input')!;
    expect(document.activeElement).toBe(input);
    const labels = [...document.querySelectorAll('[role=group]')].map((g) =>
      g.getAttribute('aria-label'),
    );
    expect(labels).toEqual(['Contacts', 'Go to']);
    press(input, 'ArrowDown');
    await nextTick();
    expect(document.querySelector('[aria-selected=true]')!.textContent).toBe('My day');
    press(input, 'ArrowDown');
    await nextTick();
    press(input, 'Enter');
    expect(w.emitted('pick')?.[0]).toEqual([groups[0]!.rows[0]]);
    w.unmount();
  });

  it('lists the shortcuts inside the palette, and says when nothing matched or search failed', async () => {
    const w = mount(LPalette, {
      attachTo: document.body,
      props: { open: true, groups: [], status: 'done' },
    });
    await nextTick();
    const keys = [...document.querySelectorAll('.l-palette-keys kbd')].map((k) => k.textContent);
    expect(keys).toEqual(['↑', '↓', '↵', 'Esc', '/', '⌘K', 'J', 'K']);
    expect(document.querySelector('.l-palette-note')!.textContent).toBe('No matches');
    await w.setProps({ status: 'failed' });
    expect(document.querySelector('[role=alert]')!.textContent!.trim()).toBe(
      'Search failed. Try again.',
    );
    w.unmount();
  });
});
