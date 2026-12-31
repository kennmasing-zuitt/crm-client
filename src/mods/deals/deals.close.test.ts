// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import WonDialog from './components/WonDialog.vue';
import type { Deal } from './deals.api';
import { dealsMocks } from './deals.mocks';
import { mockDeals } from './fixtures/deals.fixture';
import { deals, setDeals } from './fixtures/mockStore';

// Closing a deal (DECISIONS 19 + 21): the Won dialog's close date goes to moveDeal as closedOn;
// pipeline.closed holds Won and Lost closed in the last 90 Manila days.
const TODAY = '2026-12-31';
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-31T10:00:00+08:00'));
  setDeals(mockDeals(TODAY));
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('WonDialog', () => {
  const created = '2026-12-01T02:00:00.000Z';
  async function dialog() {
    const w = mount(WonDialog, {
      attachTo: document.body,
      props: { open: true, title: 'POS', amount: 5_000_000, createdAt: created },
    });
    await nextTick();
    const input = document.querySelector<HTMLInputElement>('input[type="date"]')!;
    const submit = async (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      document.querySelector<HTMLFormElement>('#deal-won-form')!.requestSubmit();
      await nextTick();
    };
    return { w, input, submit };
  }

  it('starts on today with the picker bounded by the creation day and today', async () => {
    const { input } = await dialog();
    expect(input.value).toBe(TODAY);
    expect(input.getAttribute('max')).toBe(TODAY);
    expect(input.getAttribute('min')).toBe('2026-12-01');
    expect(document.body.textContent).toContain('₱50,000');
  });

  it('refuses a future day and a day before the deal existed, then emits the date', async () => {
    const { w, submit } = await dialog();
    await submit('2027-01-01');
    expect(document.querySelector('.l-err')?.textContent).toContain('31 Dec 2026 or earlier');
    await submit('2026-11-30');
    expect(document.querySelector('.l-err')?.textContent).toContain('01 Dec 2026 or later');
    await submit('');
    expect(document.querySelector('.l-err')?.textContent).toContain('Enter a date.');
    expect(w.emitted('confirm')).toBeUndefined();
    await submit('2026-12-20');
    expect(w.emitted('confirm')).toEqual([['2026-12-20']]);
  });
});

describe('deals mocks: closedOn and pipeline.closed', () => {
  const Q = dealsMocks.Query!;
  const M = dealsMocks.Mutation!;
  const open = () => deals().find((d) => d.stage === 'PROPOSAL')!;
  const failure = (fn: () => unknown) => {
    try {
      fn();
    } catch (thrown) {
      const e = thrown as { message: string; extensions: { code: string; fields?: unknown } };
      return { code: e.extensions.code, fields: e.extensions.fields, message: e.message };
    }
    return null;
  };

  it('an earlier close date is stored as 12:00 Manila that day; none is now', async () => {
    const a = open();
    const won = (await M.moveDeal!({
      id: a.id,
      stage: 'WON',
      expectedVersion: a.version,
      closedOn: '2026-12-20',
    })) as Deal;
    expect(won.closedAt).toBe('2026-12-20T04:00:00.000Z');
    const b = open();
    const lost = (await M.moveDeal!({
      id: b.id,
      stage: 'LOST',
      expectedVersion: b.version,
      lostReason: 'PRICE',
    })) as Deal;
    expect(lost.closedAt).toBe(new Date().toISOString());
  });

  it('refuses a future day, a day before creation and a date on an open stage (closedOn)', () => {
    const d = open();
    const move = (stage: string, closedOn: string) => () =>
      M.moveDeal!({ id: d.id, stage, expectedVersion: d.version, closedOn });
    const field = [{ path: 'closedOn', rule: 'invalid' }];
    expect(failure(move('WON', '2027-01-01'))).toEqual({
      code: 'VALIDATION_ERROR',
      fields: field,
      message: 'Use today or an earlier date.',
    });
    expect(failure(move('WON', '2000-01-01'))?.message).toBe(
      'Use a date on or after the day the deal was created.',
    );
    expect(failure(move('NEGOTIATION', '2026-12-20'))?.message).toBe(
      'Only a won or lost deal takes a close date.',
    );
    expect(deals().find((x) => x.id === d.id)!.version).toBe(d.version);
  });

  it('closed lists Won then Lost of the last 90 days, latest close first, sums over all', async () => {
    const [w1, w2, w3] = deals().filter((d) => d.stage === 'WON');
    const at = (day: string) => `${day}T04:00:00.000Z`;
    const dated: Record<string, string> = {
      [w1!.id]: at('2026-10-02'), // day 91 back: outside
      [w2!.id]: at('2026-10-03'), // day 90 back: inside
      [w3!.id]: at(TODAY),
    };
    setDeals(deals().map((d) => (dated[d.id] ? { ...d, closedAt: dated[d.id]! } : d)));
    const p = (await Q.pipeline!({ scope: 'ALL' })) as {
      closed: { stage: string; count: number; total: number; deals: Deal[] }[];
    };
    expect(p.closed.map((c) => c.stage)).toEqual(['WON', 'LOST']);
    const won = p.closed[0]!;
    const ids = won.deals.map((d) => d.id);
    expect(ids).not.toContain(w1!.id);
    expect(ids).toContain(w2!.id);
    expect(ids[0]).toBe(w3!.id);
    expect(ids.at(-1)).toBe(w2!.id);
    expect(won.count).toBe(won.deals.length);
    expect(won.total).toBe(won.deals.reduce((a, d) => a + d.amount, 0));
  });
});
