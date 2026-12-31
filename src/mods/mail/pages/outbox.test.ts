// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import { GraphqlError } from '@/lib/errors/graphqlError';

import { mailMocks } from '../mail.mocks';
import OutboxPage from './OutboxPage.vue';

// The read-only outbox against the mock answers (64 held messages, 50 a page).
let refuse = false;
vi.mock('../mail.api', () => ({
  fetchOutbox: vi.fn(async (cursor: string | null) => {
    if (refuse) {
      throw new GraphqlError([
        { message: 'You do not have access to this.', extensions: { code: 'FORBIDDEN' } },
      ]);
    }
    return mailMocks.Query!.outbox!({ cursor, first: 50 });
  }),
}));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
});
const mounted = () => mount(OutboxPage, { attachTo: document.body, global: { plugins: [router] } });
afterEach(() => {
  refuse = false;
  document.body.innerHTML = '';
});

describe('Outbox', () => {
  it('pages through held messages and opens one read-only in the drawer', async () => {
    const w = mounted();
    await flushPromises();
    expect(w.findAll('tbody tr')).toHaveLength(50);
    expect(w.find('.l-heading-facts').text()).toBe('50 shown');
    expect(w.find('tbody tr').text()).toContain('Held');
    const source = w.find('tbody tr a');
    expect(source.text()).toBe('CSAT request');
    expect(source.attributes('href')).toBe('/tickets/k-401');
    await w
      .findAll('button')
      .find((b) => b.text() === 'Show more')!
      .trigger('click');
    await flushPromises();
    expect(w.findAll('tbody tr')).toHaveLength(64);
    expect(w.find('.l-heading-facts').text()).toBe('64 held');
    await w.find('tbody tr button').trigger('click');
    await flushPromises();
    const drawer = document.querySelector('[role=dialog]');
    expect(drawer?.querySelector('h2')?.textContent).toBe('How did we do? TCK-26-0002041-3');
    expect(drawer?.textContent).toContain('1 of 64 in Outbox');
    expect(drawer?.querySelector('pre')?.textContent).toContain('Rate your support experience');
    expect(drawer?.querySelectorAll('input, textarea, select')).toHaveLength(0);
    w.unmount();
  });

  it("shows the server's message when the read is refused", async () => {
    refuse = true;
    const w = mounted();
    await flushPromises();
    expect(w.find('[role=alert]').text()).toBe('You do not have access to this.');
    expect(w.find('table').exists()).toBe(false);
    w.unmount();
  });
});
