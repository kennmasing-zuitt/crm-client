// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';

import { clearNavCounts, navCounts } from '@/lib/registry/navCounts';
import type { NavEntry } from '@/lib/registry/types';

import { NAV_COUNT_REFRESH_MS, useNavCounts } from './useNavCounts';

afterEach(clearNavCounts);

function setup(entries: NavEntry[], clock = { t: 0 }) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
  });
  const list = ref(entries);
  const Host = defineComponent({
    setup() {
      useNavCounts(
        list,
        () => true,
        () => clock.t,
      );
      return () => h('div');
    },
  });
  const wrapper = mount(Host, { global: { plugins: [router] } });
  return { wrapper, router, clock, list };
}
const entry = (to: string, count?: NavEntry['count']): NavEntry => ({
  to,
  label: to,
  perm: 'activities:read',
  section: 'work',
  count,
});

describe('useNavCounts', () => {
  it('loads every count on mount; 0 and a failed load show no figure', async () => {
    setup([
      entry('/today', async () => 4),
      entry('/tickets', async () => 0),
      entry('/tasks'),
      entry('/x', () => Promise.reject(new Error('down'))),
    ]);
    await flushPromises();
    expect([...navCounts.entries()]).toEqual([['/today', 4]]);
  });

  it('refreshes on navigation at most every 30 s', async () => {
    const count = vi.fn(async () => 2);
    const { router, clock } = setup([entry('/today', count)]);
    await flushPromises();
    await router.push('/a');
    clock.t = NAV_COUNT_REFRESH_MS - 1;
    await router.push('/b');
    expect(count).toHaveBeenCalledTimes(1);
    clock.t = NAV_COUNT_REFRESH_MS;
    count.mockResolvedValue(3);
    await router.push('/c');
    await flushPromises();
    expect(count).toHaveBeenCalledTimes(2);
    expect(navCounts.get('/today')).toBe(3);
  });

  it('after unmount (sign-out) a late answer never lands and navigation stops loading', async () => {
    let answer: (n: number) => void = () => undefined;
    const count = vi.fn(() => new Promise<number>((resolve) => (answer = resolve)));
    const { wrapper, router, clock } = setup([entry('/today', count)]);
    wrapper.unmount();
    answer(9);
    await flushPromises();
    expect(navCounts.has('/today')).toBe(false);
    clock.t = 10 * NAV_COUNT_REFRESH_MS;
    await router.push('/later');
    expect(count).toHaveBeenCalledTimes(1);
  });
});
