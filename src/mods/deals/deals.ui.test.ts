// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';

import { createMockPost } from '@/lib/http/mockLink';

import DealCard from './components/DealCard.vue';
import LostDialog from './components/LostDialog.vue';
import { dealsMocks } from './deals.mocks';
import { MoveDealDoc } from './documents/mutations.api';
import { DealsDoc, PipelineDoc } from './documents/queries.api';
import { mockDeals } from './fixtures/deals.fixture';

afterEach(() => {
  document.body.innerHTML = '';
});

const deal = mockDeals('2026-12-31').find((d) => d.stage === 'PROPOSAL')!;

describe('DealCard', () => {
  function card(canMove = true) {
    return mount(DealCard, {
      attachTo: document.body,
      props: {
        deal: { ...deal, stale: true },
        largest: deal.amount * 2,
        today: '2026-12-31',
        selected: false,
        lifted: false,
        dropBefore: false,
        canMove,
        busy: false,
      },
    });
  }

  it('shows title, company, owner initials, whole pesos, the stale dot and the weight bar', () => {
    const w = card();
    expect(w.get('.deal-card-name').text()).toBe(deal.title);
    expect(w.get('.deal-card-company').text()).toBe(deal.company!.title);
    expect(w.get('.deal-card-own').text()).toMatch(/^[A-Z]{2}$/);
    expect(w.get('.deal-card-l3 b').text()).toMatch(/^₱[\d,]+$/);
    expect(w.find('[aria-label="Stale"]').exists()).toBe(true);
    expect(w.get('.l-weight').attributes('aria-label')).toContain('weight 50%');
  });

  it('"Move to…" lists every other stage and emits the pick (keyboard path)', async () => {
    const w = card();
    const trigger = w.get(`[aria-label="Move ${deal.title} to…"]`);
    await trigger.trigger('click');
    await nextTick();
    const items = w.findAll('[role="menuitem"]').map((i) => i.text());
    expect(items).toEqual(['Lead', 'Qualified', 'Negotiation', 'Won', 'Lost']);
    await w.findAll('[role="menuitem"]')[4]!.trigger('click');
    expect(w.emitted('move')).toEqual([['LOST']]);
  });

  it('readers without deals:write get no menu and no drag', async () => {
    const w = card(false);
    expect(w.find('[aria-haspopup="menu"]').exists()).toBe(false);
    await w.get('.deal-card').trigger('pointerdown');
    expect(w.emitted('grab')).toBeUndefined();
    await w.get('.deal-card-name').trigger('click');
    expect(w.emitted('open')).toHaveLength(1);
  });
});

describe('LostDialog', () => {
  it('requires one of the six reasons; the note is optional', async () => {
    const w = mount(LostDialog, { attachTo: document.body, props: { open: false, title: 'POS' } });
    await w.setProps({ open: true });
    await nextTick();
    const form = document.querySelector<HTMLFormElement>('#deal-lost-form')!;
    form.requestSubmit();
    await nextTick();
    expect(document.body.textContent).toContain('Choose a reason.');
    expect(w.emitted('confirm')).toBeUndefined();
    const select = document.querySelector<HTMLSelectElement>('select')!;
    expect(
      Array.from(select.options)
        .filter((o) => !o.hidden)
        .map((o) => o.text.trim()),
    ).toEqual(['Price', 'Competitor', 'No budget', 'No decision', 'Timing', 'Other']);
    select.value = 'TIMING';
    select.dispatchEvent(new Event('change'));
    form.requestSubmit();
    await nextTick();
    expect(w.emitted('confirm')).toEqual([[{ reason: 'TIMING', note: null }]]);
  });
});

describe('deals mocks follow the contract and the server rules', () => {
  const post = createMockPost({ deals: dealsMocks });

  it('pipeline has the four open columns with sums of their deals', async () => {
    const body = await post<{
      pipeline: { columns: { stage: string; count: number; deals: unknown[] }[] };
    }>(PipelineDoc.toString(), { scope: 'ALL' });
    expect(body.errors).toBeUndefined();
    expect(body.data!.pipeline.columns.map((c) => c.stage)).toEqual([
      'LEAD',
      'QUALIFIED',
      'PROPOSAL',
      'NEGOTIATION',
    ]);
    for (const c of body.data!.pipeline.columns) expect(c.count).toBe(c.deals.length);
  });

  it('moveDeal refuses Lost without a reason and a stale version, with their codes', async () => {
    const lost = await post(MoveDealDoc.toString(), {
      id: deal.id,
      stage: 'LOST',
      expectedVersion: 1,
    });
    expect(lost.errors?.[0]?.extensions?.code).toBe('LOST_REASON_REQUIRED');
    const stale = await post(MoveDealDoc.toString(), {
      id: deal.id,
      stage: 'LEAD',
      expectedVersion: 7,
    });
    expect(stale.errors?.[0]?.extensions?.code).toBe('VERSION_CONFLICT');
    const ok = await post<{ moveDeal: { stage: string; version: number; probability: number } }>(
      MoveDealDoc.toString(),
      { id: deal.id, stage: 'WON', expectedVersion: 1 },
    );
    expect(ok.data?.moveDeal).toMatchObject({ stage: 'WON', version: 2, probability: 100 });
    const won = await post<{ deals: { items: { id: string }[] } }>(DealsDoc.toString(), {
      filter: { stage: 'WON' },
      first: 50,
    });
    expect(won.data!.deals.items.map((d) => d.id)).toContain(deal.id);
  });
});
