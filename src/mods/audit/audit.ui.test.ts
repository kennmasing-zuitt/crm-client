// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';

import * as api from './audit.api';
import AuditTable from './components/AuditTable.vue';
import AuditPage from './pages/AuditPage.vue';

// Audit log screens (staff integration screenshot review): the phone keeps Event, Time and
// Outcome legible; the page shows the spinner until the first page of events arrives.
vi.mock('./audit.api', () => ({
  fetchAuditEvents: vi.fn(),
  fetchAuditActors: vi.fn(async () => []),
}));

const event = {
  id: 'e1',
  at: '2026-12-31T01:30:00.000Z',
  action: 'SIGN_IN',
  category: 'AUTH',
  actorName: 'Maria Lourdes Santos',
  actorRoleLabel: 'Super Admin',
  outcome: 'SUCCESS',
  reason: null,
  ip: '127.0.0.1',
} as unknown as api.AuditEventRow;

describe('audit log', () => {
  it('under 960 px only Event, Time and Outcome stay (the rest is wide-only)', () => {
    const w = mount(AuditTable, { props: { events: [event], empty: 'No events' } });
    const shown = w
      .findAll('th')
      .filter((th) => !th.classes().includes('l-hide-s'))
      .map((th) => th.text());
    expect(shown).toEqual(['Event', 'Time', 'Outcome']);
    expect(w.findAll('th').map((th) => th.text())).toContain('Actor');
  });

  it('shows the spinner until the events arrive, then the table', async () => {
    let answer!: (page: Awaited<ReturnType<typeof api.fetchAuditEvents>>) => void;
    vi.mocked(api.fetchAuditEvents).mockReturnValue(new Promise((r) => (answer = r)));
    const w = mount(AuditPage, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    expect(w.find('[role="status"]').exists()).toBe(true);
    expect(w.find('table').exists()).toBe(false);
    answer({ items: [event], total: 1 } as never);
    await flushPromises();
    expect(w.find('[role="status"]').exists()).toBe(false);
    expect(w.find('table').exists()).toBe(true);
    expect(w.find('.l-heading-facts').text()).toBe('1 event');
  });
});
