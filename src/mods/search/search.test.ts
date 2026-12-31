// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';

import SearchPalette from './components/SearchPalette.vue';
import { recordPath, TYPE_LABELS } from './paths';

vi.mock('./search.api', () => ({
  searchRecords: vi.fn(async () => [
    { type: 'CONTACT', id: 'c1', title: 'Maricel Dizon', meta: 'Lakbay Freight Inc.' },
    { type: 'DEAL', id: 'd1', title: 'Segment rollout', meta: 'Proposal' },
  ]),
}));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
});
const destinations = [
  { to: '/today', label: 'My day', section: null },
  { to: '/segments', label: 'Segments', section: 'Marketing' },
];
afterEach(() => {
  document.body.innerHTML = '';
});

function mounted() {
  return mount(SearchPalette, {
    attachTo: document.body,
    props: { open: false, destinations },
    global: { plugins: [router] },
  });
}
const groupLabels = () =>
  [...document.querySelectorAll('[role=group]')].map((g) => g.getAttribute('aria-label'));

describe('SearchPalette (records by type, then Go to)', () => {
  it("lists the reader's nav destinations under Go to before anything is typed", async () => {
    const w = mounted();
    await w.setProps({ open: true });
    expect(groupLabels()).toEqual(['Go to']);
    document.querySelector<HTMLElement>('[role=option]')!.click();
    await flushPromises();
    expect(router.currentRoute.value.path).toBe('/today');
    expect(w.emitted('close')).toHaveLength(1);
    w.unmount();
  });

  it('groups hits by record type first, then the destinations that match', async () => {
    vi.useFakeTimers();
    const w = mounted();
    await w.setProps({ open: true });
    const input = document.querySelector<HTMLInputElement>('.l-palette-input')!;
    input.value = 'seg';
    input.dispatchEvent(new Event('input'));
    await nextTick();
    await vi.advanceTimersByTimeAsync(200);
    vi.useRealTimers();
    await flushPromises();
    expect(groupLabels()).toEqual(['Contacts', 'Deals', 'Go to']);
    const options = [...document.querySelectorAll('[role=option]')].map((o) => o.textContent);
    expect(options.at(-1)).toBe('SegmentsMarketing');
    document.querySelectorAll<HTMLElement>('[role=option]')[0]!.click();
    await flushPromises();
    expect(router.currentRoute.value.path).toBe('/contacts/c1');
    w.unmount();
  });
});

describe('record paths', () => {
  it('a segment hit opens its segment page (DECISIONS 16: SEGMENT is a record type)', () => {
    expect(recordPath({ type: 'SEGMENT', id: 's 1' })).toBe('/segments/s%201');
    expect(TYPE_LABELS.SEGMENT).toBe('Segments');
    expect(recordPath({ type: 'ACTIVITY', id: 'a1' })).toBeNull();
  });
});
