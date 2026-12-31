// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import TicketsPanel from './components/TicketsPanel.vue';
import * as api from './tickets.api';

// The Tickets panel while its read is in flight: the spinner, no "No tickets" the server has not
// said.
vi.mock('./tickets.api', () => ({ fetchTickets: vi.fn() }));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
});
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

describe('TicketsPanel while loading', () => {
  it('shows no "No tickets" before the answer', async () => {
    const answer = deferred<Awaited<ReturnType<typeof api.fetchTickets>>>();
    vi.mocked(api.fetchTickets).mockReturnValue(answer.promise);
    const w = mount(TicketsPanel, {
      props: { record: { type: 'CONTACT', id: 'c1' } },
      global: { plugins: [router] },
    });
    expect(w.find('[role="status"]').exists()).toBe(true);
    expect(w.text()).not.toContain('No tickets');
    answer.resolve({ items: [], total: 0, nextCursor: null } as never);
    await flushPromises();
    expect(w.text()).toContain('No tickets');
    expect(w.find('[role="status"]').exists()).toBe(false);
  });
});
