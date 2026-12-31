// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';

import { CRM } from '@/components/crm/keys';
import { GraphqlError } from '@/lib/errors/graphqlError';

import type { LogActivityInput } from '../activities.api';
import { onActivityLogged } from '../lib/signals';
import { logOne, resetStore, type LogIn } from '../mocks/store';
import LogPanel from './LogPanel.vue';

// The Log composer against the mock store (the same rules the mock mode uses). Clock fixed at
// Thursday 31 December 2026, 09:30 Manila.
const calls: LogActivityInput[] = [];
let fail: GraphqlError | null = null;
vi.mock('../activities.api', () => ({
  logActivity: vi.fn(async (input: LogActivityInput) => {
    calls.push(input);
    if (fail) throw fail;
    return logOne(input as LogIn);
  }),
}));

const record = { type: 'CONTACT' as const, id: 'c-101' };
const crm = {
  can: () => true,
  panels: [],
  searchRecords: async () => [],
  loadOwners: async () => [],
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-31T01:30:00.000Z'), toFake: ['Date'] });
  resetStore();
  calls.length = 0;
  fail = null;
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
});
const mounted = () =>
  mount(LogPanel, {
    attachTo: document.body,
    props: { record },
    global: { plugins: [router], provide: { [CRM]: crm } },
  });
const button = (w: ReturnType<typeof mounted>, name: string) =>
  w.findAll('button').find((b) => b.text() === name)!;

describe('Log composer', () => {
  it('Log call from the header focuses Outcome; Save logs the call: 2 clicks', async () => {
    const w = mounted();
    const logged = vi.fn();
    onActivityLogged(logged);
    w.vm.$el.querySelector('[role=tab]:nth-child(2)').click();
    await nextTick();
    await router.replace('/contacts/c-101?compose=call');
    await flushPromises();
    expect(router.currentRoute.value.query.compose).toBeUndefined();
    expect(document.activeElement?.closest('.l-field')?.textContent).toContain('Outcome');
    expect(w.find('[role=tab][aria-selected=true]').text()).toBe('Call');
    await button(w, 'Save').trigger('click');
    await flushPromises();
    expect(calls).toEqual([
      {
        kind: 'CALL',
        subject: 'Connected call',
        body: '',
        links: { contactIds: ['c-101'] },
        direction: 'OUT',
        callOutcome: 'CONNECTED',
      },
    ]);
    expect(logged).toHaveBeenCalledTimes(1);
    expect(logged.mock.calls[0]![0].record).toEqual(record);
    expect(w.find('[data-follow-up-prompt]').text()).toContain('Call logged');
    w.unmount();
  });

  it('?compose=email (a deep link) opens Email once; the query is taken off the URL', async () => {
    await router.replace('/contacts/c-101?view=x&compose=email');
    const w = mounted();
    await flushPromises();
    expect(w.find('[role=tab][aria-selected=true]').text()).toBe('Email');
    expect(router.currentRoute.value.query).toEqual({ view: 'x' });
    expect(document.activeElement?.closest('.l-field')?.textContent).toContain('Subject');
    await w.find('input:not([type=datetime-local])').setValue('Price list');
    await w.find('form').trigger('submit');
    await flushPromises();
    expect(calls[0]).toMatchObject({ kind: 'EMAIL', subject: 'Price list', direction: 'OUT' });
    w.unmount();
  });

  it('the follow-up prompt makes a task with the same links, then closes', async () => {
    const w = mounted();
    await w.find('form').trigger('submit');
    await flushPromises();
    await button(w, 'Tue 5 Jan').trigger('click');
    await flushPromises();
    expect(calls[1]).toEqual({
      kind: 'TASK',
      subject: 'Follow up: Connected call',
      links: { contactIds: ['c-101'] },
      dueOn: '2027-01-05',
    });
    expect(w.find('[data-follow-up-prompt]').exists()).toBe(false);
    w.unmount();
  });

  it('a call with a follow-up date sends followUpOn and asks nothing more', async () => {
    const w = mounted();
    await w.find('input[type=date]').setValue('2027-01-05');
    await w.find('form').trigger('submit');
    await flushPromises();
    expect(calls[0]!.followUpOn).toBe('2027-01-05');
    expect(w.find('[data-follow-up-prompt]').exists()).toBe(false);
    w.unmount();
  });

  it('blocks a meeting without a subject before calling the server', async () => {
    const w = mounted();
    await w
      .findAll('[role=tab]')
      .find((t) => t.text() === 'Meeting')!
      .trigger('click');
    await w.find('form').trigger('submit');
    await flushPromises();
    expect(calls).toEqual([]);
    const subject = w.findAll('.l-field').find((f) => f.text().startsWith('Subject'))!;
    expect(subject.find('.l-err').text()).toBe('Required.');
    w.unmount();
  });

  it("shows the server's field message under its field and keeps the input", async () => {
    fail = new GraphqlError([
      {
        message: 'Some fields need attention.',
        extensions: {
          code: 'VALIDATION_ERROR',
          fields: [{ path: 'input.subject', message: 'At most 160 characters.' }],
        },
      },
    ]);
    const w = mounted();
    await w
      .findAll('[role=tab]')
      .find((t) => t.text() === 'Email')!
      .trigger('click');
    await w.find('input:not([type=datetime-local])').setValue('Revised quote');
    await w.find('form').trigger('submit');
    await flushPromises();
    const subject = w.findAll('.l-field').find((f) => f.text().startsWith('Subject'))!;
    expect(subject.find('.l-err').text()).toBe('At most 160 characters.');
    expect(subject.find('input').element.value).toBe('Revised quote');
    w.unmount();
  });

  it('shows a non-field server error in words (LINK_REQUIRED)', async () => {
    fail = new GraphqlError([
      { message: 'Link at least one record.', extensions: { code: 'LINK_REQUIRED' } },
    ]);
    const w = mounted();
    await w.find('form').trigger('submit');
    await flushPromises();
    expect(w.find('form [role=alert]').text()).toBe('Link at least one record.');
    w.unmount();
  });
});
