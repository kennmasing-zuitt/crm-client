// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import { CRM } from '@/components/crm/keys';
import { useToast } from '@/components/ui';
import { GraphqlError } from '@/lib/errors/graphqlError';
import { navCounts } from '@/lib/registry/navCounts';

import { activitiesMocks } from '../activities.mocks';
import { completeOne, logOne, resetStore, taskPage, type LogIn } from '../mocks/store';
import TasksPage from './TasksPage.vue';
import TodayPage from './TodayPage.vue';

// My day and Tasks against the mock store. Clock: Thursday 31 December 2026, 09:30 Manila.
let conflict = false;
vi.mock('../activities.api', () => ({
  fetchMyDay: vi.fn(async () => activitiesMocks.Query!.myDay!({})),
  fetchMyTasks: vi.fn(async ({ open, cursor }: { open: boolean; cursor: string | null }) =>
    taskPage(open, cursor, 50),
  ),
  completeTask: vi.fn(async (t: { id: string; version: number }) => {
    if (conflict) {
      throw new GraphqlError([
        { message: 'Someone else changed this task.', extensions: { code: 'VERSION_CONFLICT' } },
      ]);
    }
    return completeOne(t.id, t.version);
  }),
  logActivity: vi.fn(async (input: LogIn) => logOne(input)),
}));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
});
function mountPage(page: typeof TodayPage | typeof TasksPage, held: string[] | null = null) {
  const can = (key: string) => held === null || held.includes(key);
  const crm = { can, panels: [], searchRecords: async () => [], loadOwners: async () => [] };
  return mount(page, {
    attachTo: document.body,
    global: { plugins: [router], provide: { [CRM]: crm } },
  });
}
const rowsOf = (el: Element | null) =>
  [...(el?.querySelectorAll('.a-row') ?? [])].map((r) =>
    r.textContent?.replace(/\s+/g, ' ').trim(),
  );

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-31T01:30:00.000Z'), toFake: ['Date'] });
  resetStore();
  conflict = false;
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('My day', () => {
  it('shows the four lists in reading order with counts, links and words', async () => {
    const w = mountPage(TodayPage);
    await flushPromises();
    const titles = w.findAll('.a-card > h2').map((h) => h.text().replace(/\s+/g, ' '));
    expect(titles).toEqual(['Tasks 5', 'Follow-ups 3', 'Stale deals 4', 'SLA risk 2']);
    expect(w.find('.l-heading-facts').text()).toBe(
      'Thu 31 Dec 2026 · 5 tasks · 2 overdue · 3 follow-ups · 4 stale deals · 2 SLA risk',
    );
    const tasks = w.find('[aria-labelledby=myday-tasks]').element;
    expect(rowsOf(tasks)[0]).toBe(
      'Done: Send signed contractSend signed contract, Ramon AquinoOverdue 2d',
    );
    expect(tasks.querySelector('.a-row.is-overdue a')?.getAttribute('href')).toBe(
      '/contacts/c-102',
    );
    const stale = rowsOf(w.find('[data-myday=stale]').element);
    expect(stale[3]).toContain('₱2,987,000.50');
    expect(stale[3]).toContain('Stale 9d');
    const sla = w.find('[data-myday=sla]');
    expect(sla.findAll('.l-chip').map((c) => c.text())).toEqual([
      'Breached 2h 18m',
      'Due in 1h 12m',
    ]);
    expect(sla.find('a').attributes('href')).toBe('/tickets/k-401');
    expect(navCounts.get('/today')).toBe(5);
    w.unmount();
  });

  it('leaves out the lists the reader may not see (Support Agent: no deals)', async () => {
    const w = mountPage(TodayPage, ['activities:read', 'activities:write', 'tickets:read']);
    await flushPromises();
    expect(w.findAll('.a-card > h2').map((h) => h.text().split(' ')[0])).toEqual(['Tasks', 'SLA']);
    expect(w.find('.l-heading-facts').text()).not.toContain('stale');
    w.unmount();
  });

  it('completes a task in place, asks for a follow-up, then the row leaves', async () => {
    const w = mountPage(TodayPage);
    await flushPromises();
    await w.find('[data-task=t-1] input[type=checkbox]').setValue(true);
    await flushPromises();
    const prompt = w.find('[data-task=t-1] [data-follow-up-prompt]');
    expect(prompt.text()).toContain('Done: Send signed contract');
    await prompt
      .findAll('button')
      .find((b) => b.text() === 'Tue 5 Jan')!
      .trigger('click');
    await flushPromises();
    expect(w.find('[data-task=t-1]').exists()).toBe(false);
    const open = taskPage(true, null, 50).items.map((t) => [t.subject, t.dueOn]);
    expect(open).toContainEqual(['Follow up: Send signed contract', '2027-01-05']);
    expect(w.findAll('.a-card > h2')[0]!.text().replace(/\s+/g, ' ')).toBe('Tasks 4');
    w.unmount();
  });

  it('a stale version shows the server message and reloads the list', async () => {
    conflict = true;
    const w = mountPage(TodayPage);
    await flushPromises();
    await w.find('[data-task=t-2] input[type=checkbox]').setValue(true);
    await flushPromises();
    expect(useToast().toasts.value.at(-1)).toMatchObject({
      tone: 'error',
      text: 'Someone else changed this task.',
    });
    expect(w.find('[data-task=t-2] [data-follow-up-prompt]').exists()).toBe(false);
    w.unmount();
  });

  it('one task reads in the singular', async () => {
    for (const id of ['t-1', 't-2', 't-3', 't-4']) completeOne(id, 1);
    const w = mountPage(TodayPage);
    await flushPromises();
    expect(w.find('.l-heading-facts').text()).toContain('1 task · 0 overdue');
    w.unmount();
  });

  it('empty lists say so in one plain row', async () => {
    for (const id of ['t-1', 't-2', 't-3', 't-4', 't-5']) completeOne(id, 1);
    const w = mountPage(TodayPage);
    await flushPromises();
    expect(rowsOf(w.find('[aria-labelledby=myday-tasks]').element)).toEqual(['No tasks']);
    expect(w.find('.l-heading-facts').text()).toContain('0 tasks · 0 overdue');
    expect(navCounts.has('/today')).toBe(false);
    w.unmount();
  });
});

describe('Tasks', () => {
  it('lists open tasks by due date and done ones on their tab', async () => {
    const w = mountPage(TasksPage);
    await flushPromises();
    const subjects = w.findAll('tbody tr').map((r) => r.find('td').text());
    expect(subjects).toHaveLength(7);
    expect(subjects[0]).toContain('Send signed contract');
    expect(w.find('.l-heading-facts').text()).toBe('7 open · 2 overdue');
    await w.findAll('[role=tab]')[1]!.trigger('click');
    await flushPromises();
    expect(w.findAll('tbody tr').map((r) => r.find('td').text())).toEqual([
      'Send meeting notes',
      'Collect signed NDA',
    ]);
    expect(w.find('input[type=checkbox]').exists()).toBe(false);
    w.unmount();
  });

  it('completing from the list asks for a follow-up above the table', async () => {
    const w = mountPage(TasksPage);
    await flushPromises();
    await w.find('tbody input[type=checkbox]').setValue(true);
    await flushPromises();
    expect(w.findAll('tbody tr')).toHaveLength(6);
    expect(w.find('[data-follow-up-prompt]').text()).toContain('Done: Send signed contract');
    await w
      .findAll('button')
      .find((b) => b.text() === 'No follow-up')!
      .trigger('click');
    expect(w.find('[data-follow-up-prompt]').exists()).toBe(false);
    w.unmount();
  });

  it('while the first page loads: no figures in the heading, the table says Loading', async () => {
    const api = await import('../activities.api');
    let answer!: () => void;
    vi.mocked(api.fetchMyTasks).mockImplementationOnce(
      ({ open, cursor }) =>
        new Promise((resolve) => (answer = () => resolve(taskPage(open, cursor, 50) as never))),
    );
    const w = mountPage(TasksPage);
    await flushPromises();
    expect(w.find('.l-heading-facts').exists()).toBe(false);
    expect(w.find('tbody').text()).toBe('Loading');
    answer();
    await flushPromises();
    expect(w.find('.l-heading-facts').text()).toBe('7 open · 2 overdue');
    w.unmount();
  });
});
