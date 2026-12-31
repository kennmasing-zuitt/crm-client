// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';

import { companiesMocks } from './companies.mocks';
import RecordActions from './components/RecordActions.vue';
import { MOCK_COMPANIES } from './fixtures/companies';
import { bareHost, checkForm, emptyForm, toInput } from './lib/form';
import { useCursorList } from './lib/useCursorList';
import { filterOf, queryFromState, rangeOf, sortOf, stateFromQuery } from './lib/views';

describe('company form', () => {
  it('stores a bare host and nulls empty optionals', () => {
    expect(bareHost(' https://www.Ayala.com.ph/about?x=1 ')).toBe('www.ayala.com.ph');
    const input = toInput(
      { ...emptyForm(), name: ' Ayala Land ', domain: 'HTTP://ayalaland.com.ph/' },
      false,
    );
    expect(input).toEqual({
      name: 'Ayala Land',
      domain: 'ayalaland.com.ph',
      industry: null,
      size: null,
      city: null,
      province: null,
      phone: null,
    });
  });

  it('sends ownerId only for readers who may assign records', () => {
    expect(toInput({ ...emptyForm(), name: 'A', ownerId: 'u1' }, true).ownerId).toBe('u1');
    expect(toInput({ ...emptyForm(), name: 'A', ownerId: 'u1' }, false)).not.toHaveProperty(
      'ownerId',
    );
  });

  it('names the field of each bad value before a round trip', () => {
    expect(checkForm(emptyForm())).toEqual({ name: 'Enter the company name.' });
    const errors = checkForm({ ...emptyForm(), name: 'A', domain: 'not a host', phone: '8123' });
    expect(Object.keys(errors).sort()).toEqual(['domain', 'phone']);
    expect(
      checkForm({
        ...emptyForm(),
        name: 'A',
        domain: 'ayalaland.com.ph',
        phone: '+63 2 8123 4567',
      }),
    ).toEqual({});
  });
});

describe('company list state', () => {
  it('round-trips the URL and builds the server filter', () => {
    const state = stateFromQuery({ view: 'mine', industry: 'BPO', size: 'BAD', q: 'a' });
    expect(queryFromState(state)).toEqual({ view: 'mine', industry: 'BPO', q: 'a' });
    expect(filterOf(state, 'me')).toEqual({ q: null, industry: 'BPO', size: null, ownerId: 'me' });
    expect(rangeOf(2, 20, 45)).toBe('21–40 of 45');
    expect(rangeOf(1, 20, 0)).toBe('0 of 0');
  });

  it('Recently active (DECISIONS 20) is a view in the URL that orders by last activity', () => {
    const recent = stateFromQuery({ view: 'recent' });
    expect(queryFromState(recent)).toEqual({ view: 'recent' });
    expect([sortOf(recent), sortOf(stateFromQuery({}))]).toEqual([
      'LAST_ACTIVITY_DESC',
      'NAME_ASC',
    ]);
    expect(stateFromQuery({ view: 'nonsense' }).view).toBe('all');
  });
});

describe('companies mocks', () => {
  const q = companiesMocks.Query!;
  const m = companiesMocks.Mutation!;
  it('has 40 companies in name order', () => {
    expect(MOCK_COMPANIES).toHaveLength(40);
    const page = q.companies!({ first: 50 }) as { items: { name: string }[]; total: number };
    expect(page.total).toBe(40);
    expect(page.items.map((c) => c.name)).toEqual(
      [...page.items.map((c) => c.name)].sort((a, b) => a.localeCompare(b)),
    );
  });

  it('orders LAST_ACTIVITY_DESC newest first, never-active last, like the server', () => {
    const page = q.companies!({ sort: 'LAST_ACTIVITY_DESC', first: 50 }) as {
      items: { lastActivityAt: string | null }[];
    };
    const at = page.items.map((c) => c.lastActivityAt);
    const active = at.filter((v): v is string => v !== null);
    expect(active).toEqual([...active].sort().reverse());
    expect(at.slice(active.length).every((v) => v === null)).toBe(true);
    expect(at.at(-1)).toBeNull();
  });

  it('refuses a name that differs only in case and punctuation', () => {
    expect(() => m.createCompany!({ input: { name: 'banahaw foods corp' } })).toThrow(
      expect.objectContaining({ extensions: { code: 'COMPANY_NAME_TAKEN' } }),
    );
  });

  it('checks the version and archives out of the list', () => {
    const made = m.createCompany!({ input: { name: 'Siargao Surf Co.' } }) as { id: string };
    expect(() =>
      m.updateCompany!({ id: made.id, expectedVersion: 9, input: { name: 'X' } }),
    ).toThrow(expect.objectContaining({ extensions: { code: 'VERSION_CONFLICT' } }));
    m.archiveCompany!({ id: made.id, expectedVersion: 1 });
    expect((q.companies!({ filter: { q: 'siargao' } }) as { total: number }).total).toBe(0);
  });
});

describe('useCursorList', () => {
  it('steps forward by cursor, back without asking twice, and restarts on a new filter', async () => {
    const fetch = vi.fn(
      async ({ cursor }: { filter: string; cursor: string | null; first: number }) => {
        const at = Number(cursor ?? 0);
        return { items: [at], total: 45, nextCursor: at + 20 < 45 ? String(at + 20) : null };
      },
    );
    const filter = ref('a');
    let list!: ReturnType<typeof useCursorList<number, string, Awaited<ReturnType<typeof fetch>>>>;
    mount(
      defineComponent({
        setup: () => ((list = useCursorList(fetch, () => filter.value, 20)), () => h('i')),
      }),
    );
    await flushPromises();
    expect(list.pageCount.value).toBe(3);
    list.next();
    await flushPromises();
    list.next();
    await flushPromises();
    expect(list.page.value).toBe(3);
    expect(fetch).toHaveBeenLastCalledWith({ filter: 'a', cursor: '40', first: 20 });
    list.next();
    expect(list.page.value).toBe(3);
    list.previous();
    await flushPromises();
    expect(fetch).toHaveBeenLastCalledWith({ filter: 'a', cursor: '20', first: 20 });
    filter.value = 'b';
    await nextTick();
    await flushPromises();
    expect(list.page.value).toBe(1);
    expect(fetch).toHaveBeenLastCalledWith({ filter: 'b', cursor: null, first: 20 });
  });
});

describe('RecordActions', () => {
  afterEach(() => vi.unstubAllGlobals());
  const narrowAt = (matches: boolean) =>
    vi.stubGlobal('matchMedia', () => ({
      matches,
      addEventListener() {},
      removeEventListener() {},
    }));
  const buttons = (w: ReturnType<typeof mount>) =>
    w.findAll('button').map((b) => b.text() || b.attributes('aria-label'));

  it('holds Log call as the primary with Email, Task and the ⋯ menu for writers', async () => {
    narrowAt(false);
    const w = mount(RecordActions, { props: { canLog: true, canWrite: true, noun: 'contact' } });
    expect(buttons(w)).toEqual(['Log call', 'Email', 'Task', 'More contact actions']);
    expect(w.find('.l-btn-primary').text()).toBe('Log call');
    await w.find('[aria-label="More contact actions"]').trigger('click');
    expect(w.findAll('[role=menuitem]').map((b) => b.text())).toEqual(['Edit', 'Archive']);
    await w.findAll('button')[0]!.trigger('click');
    expect(w.emitted('compose')?.[0]).toEqual(['call']);
  });

  it('moves Email and Task into the menu under 960 px; readers get no menu at all', async () => {
    narrowAt(true);
    const w = mount(RecordActions, { props: { canLog: true, canWrite: false, noun: 'company' } });
    await w.find('[aria-label="More company actions"]').trigger('click');
    expect(w.findAll('[role=menuitem]').map((b) => b.text())).toEqual(['Email', 'Task']);
    narrowAt(false);
    const reader = mount(RecordActions, {
      props: { canLog: false, canWrite: false, noun: 'company' },
    });
    expect(reader.findAll('button')).toHaveLength(0);
  });
});
