// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import DealsPanel from './components/DealsPanel.vue';
import * as api from './deals.api';

// The Deals panel while its read is in flight: the spinner, no "0" and no "No deals" the server
// has not said.
vi.mock('./deals.api', () => ({ fetchDeals: vi.fn() }));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
});
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

describe('DealsPanel while loading', () => {
  it('shows no count and no "No deals" before the answer', async () => {
    const answer = deferred<Awaited<ReturnType<typeof api.fetchDeals>>>();
    vi.mocked(api.fetchDeals).mockReturnValue(answer.promise);
    const w = mount(DealsPanel, {
      props: { record: { type: 'CONTACT', id: 'c1' } },
      global: { plugins: [router] },
    });
    expect(w.find('[role="status"]').exists()).toBe(true);
    expect(w.find('.l-count').exists()).toBe(false);
    expect(w.text()).not.toContain('No deals');
    answer.resolve({ items: [], total: 0, nextCursor: null });
    await flushPromises();
    expect(w.get('.l-count').text()).toBe('0');
    expect(w.text()).toContain('No deals');
    expect(w.find('[role="status"]').exists()).toBe(false);
  });
});
