// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import * as api from './companies.api';
import CompanyCard from './components/CompanyCard.vue';

// The Company panel while its read is in flight: the spinner, never an empty box.
vi.mock('./companies.api', () => ({ fetchCompany: vi.fn() }));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
});
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

describe('CompanyCard while loading', () => {
  it('shows the spinner until the company arrives, then its name', async () => {
    const answer = deferred<Awaited<ReturnType<typeof api.fetchCompany>>>();
    vi.mocked(api.fetchCompany).mockReturnValue(answer.promise);
    const w = mount(CompanyCard, { props: { id: 'k1' }, global: { plugins: [router] } });
    expect(w.find('[role="status"]').exists()).toBe(true);
    answer.resolve({ id: 'k1', name: 'Tibay Steel' } as never);
    await flushPromises();
    expect(w.find('[role="status"]').exists()).toBe(false);
    expect(w.text()).toContain('Tibay Steel');
  });
});
