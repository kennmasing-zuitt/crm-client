import { describe, expect, it } from 'vitest';

import { mockDeals } from './fixtures/deals.fixture';
import {
  buildBoard,
  insertDeal,
  isNoop,
  moveLocal,
  replaceDeal,
  type BoardColumn,
} from './lib/board';
import { pickTarget } from './lib/drop';
import { checkForm, createInput, emptyForm } from './lib/form';
import { centavosToInput, parsePesos, peso, pesoWhole } from './lib/money';
import { initials, signalOf } from './lib/signal';
import { filterColumns, readView, viewQuery } from './lib/view';

const TODAY = '2026-12-31';
const deals = mockDeals(TODAY);
const byStage = (stage: string) => deals.filter((d) => d.stage === stage);
type Pipeline = Parameters<typeof buildBoard>[0];
const column = (stage: string, count?: number, total?: number) => {
  const list = byStage(stage);
  return {
    stage,
    probability: list[0]?.probability ?? 0,
    count: count ?? list.length,
    total: total ?? list.reduce((a, d) => a + d.amount, 0),
    weighted: list.reduce((a, d) => a + d.weighted, 0),
    deals: list,
  };
};
const open = ['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION'].map((s) => column(s));
// LOST: the server holds 9 closed in the window and lists fewer (count/total cover all 9).
const closed = [column('WON'), column('LOST', 9, 123_456_00)];
const board = () => buildBoard({ columns: open, closed } as Pipeline);
const col = (cols: BoardColumn[], stage: string) => cols.find((c) => c.stage === stage)!;

describe('money in centavos', () => {
  it('formats whole pesos and two decimals with grouping', () => {
    expect(pesoWhole(437_200_000)).toBe('₱4,372,000');
    expect(pesoWhole(149)).toBe('₱1');
    expect(pesoWhole(150)).toBe('₱2');
    expect(peso(124_000_050)).toBe('₱1,240,000.50');
    expect(peso(0)).toBe('₱0.00');
  });
  it('parses typed pesos without floating point', () => {
    expect(parsePesos('1,240,000.5')).toBe(124_000_050);
    expect(parsePesos('₱ 50000')).toBe(5_000_000);
    expect(parsePesos('0.07')).toBe(7);
    expect(parsePesos('1.234')).toBeNull();
    expect(parsePesos('abc')).toBeNull();
    expect(parsePesos('')).toBeNull();
    expect(centavosToInput(124_000_050)).toBe('1240000.50');
    expect(centavosToInput(5_000_000)).toBe('50000');
  });
});

describe('card signal (next activity word)', () => {
  const base = deals.find((d) => d.stage === 'LEAD')!;
  const at = (state: 'OVERDUE' | 'TODAY' | 'FUTURE' | 'NONE', date: string | null) => ({
    ...base,
    nextActivity: { state, at: date },
  });
  it('reads Overdue nd / Today / a short date / No activity', () => {
    expect(signalOf(at('OVERDUE', '2026-12-28'), TODAY)).toEqual({
      text: 'Overdue 3d',
      tone: 'danger',
    });
    expect(signalOf(at('TODAY', TODAY), TODAY)).toEqual({ text: 'Today', tone: 'today' });
    expect(signalOf(at('FUTURE', '2027-01-11'), TODAY)).toEqual({
      text: 'Mon 11 Jan',
      tone: 'future',
    });
    expect(signalOf(at('FUTURE', '2027-09-01'), TODAY).text).toBe('Wed 1 Sep 2027');
    expect(signalOf({ ...at('NONE', null), stale: false }, TODAY).text).toBe('No activity');
  });
  it('says Stale nd when there is nothing scheduled on a stale deal', () => {
    const stale = { ...at('NONE', null), stale: true, lastActivityAt: '2026-12-20T07:00:00.000Z' };
    expect(signalOf(stale, TODAY)).toEqual({ text: 'Stale 11d', tone: 'waiting' });
  });
  it('closed deals show Won / Lost with the Manila close date', () => {
    const won = { ...base, stage: 'WON' as const, closedAt: '2026-10-07T17:30:00.000Z' };
    expect(signalOf(won, TODAY)).toEqual({ text: 'Won 8 Oct', tone: 'success' });
    expect(signalOf({ ...won, stage: 'LOST' }, TODAY).text).toBe('Lost 8 Oct');
  });
  it('initials take the first and last word', () => {
    expect(initials('Antonio Bautista')).toBe('AB');
    expect(initials('Ma. Lourdes de la Cruz')).toBe('MC');
    expect(initials('Cher')).toBe('C');
  });
});

describe('board data', () => {
  it("builds six columns from pipeline columns + closed; counts and sums are the server's", () => {
    const cols = board();
    expect(cols.map((c) => c.stage)).toEqual([
      'LEAD',
      'QUALIFIED',
      'PROPOSAL',
      'NEGOTIATION',
      'WON',
      'LOST',
    ]);
    expect(col(cols, 'WON').complete).toBe(true);
    expect(col(cols, 'LOST').complete).toBe(false);
    expect(col(cols, 'LOST').count).toBe(9);
    expect(col(cols, 'LOST').total).toBe(123_456_00);
    expect(col(cols, 'WON').deals.map((d) => d.id)).toEqual(byStage('WON').map((d) => d.id));
  });

  it('a stage the server leaves out is an empty column (no closed deals in the window)', () => {
    const cols = buildBoard({ columns: open, closed: [] } as unknown as Pipeline);
    expect(col(cols, 'WON')).toMatchObject({ count: 0, total: 0, deals: [], complete: true });
    expect(col(cols, 'LOST')).toMatchObject({ count: 0, total: 0, deals: [], complete: true });
  });

  it('moves a deal before another and moves its amount and weighted with it', () => {
    const cols = board();
    const deal = col(cols, 'LEAD').deals[0]!;
    const before = col(cols, 'PROPOSAL').deals[1]!.id;
    const next = moveLocal(cols, deal.id, 'PROPOSAL', before);
    const proposal = col(next, 'PROPOSAL');
    expect(proposal.deals[1]!.id).toBe(deal.id);
    expect(proposal.deals[1]!.weighted).toBe(Math.round(deal.amount * 0.5));
    expect(proposal.count).toBe(col(cols, 'PROPOSAL').count + 1);
    expect(proposal.total).toBe(col(cols, 'PROPOSAL').total + deal.amount);
    expect(col(next, 'LEAD').weighted).toBe(col(cols, 'LEAD').weighted - deal.weighted);
    expect(col(cols, 'LEAD').deals[0]!.id).toBe(deal.id); // the old board is untouched (rollback)
  });

  it('a drop on Won goes to the top and closes; leaving Won clears the close', () => {
    const cols = board();
    const deal = col(cols, 'NEGOTIATION').deals[0]!;
    const won = moveLocal(cols, deal.id, 'WON', null);
    expect(col(won, 'WON').deals[0]).toMatchObject({ id: deal.id, stage: 'WON', probability: 100 });
    expect(col(won, 'WON').deals[0]!.closedAt).not.toBeNull();
    const back = moveLocal(won, deal.id, 'LEAD', null);
    expect(col(back, 'LEAD').deals.at(-1)).toMatchObject({
      id: deal.id,
      closedAt: null,
      lostReason: null,
    });
  });

  it('knows a drop that changes nothing', () => {
    const cols = board();
    const [a, b] = col(cols, 'LEAD').deals;
    expect(isNoop(cols, a!.id, 'LEAD', b!.id)).toBe(true);
    expect(isNoop(cols, a!.id, 'LEAD', a!.id)).toBe(true);
    expect(isNoop(cols, a!.id, 'LEAD', null)).toBe(false);
    expect(isNoop(cols, a!.id, 'QUALIFIED', null)).toBe(false);
  });

  it('takes the server copy in place and adds new deals at the end of their column', () => {
    const cols = board();
    const deal = col(cols, 'QUALIFIED').deals[0]!;
    const changed = replaceDeal(cols, {
      ...deal,
      amount: deal.amount + 100,
      weighted: deal.weighted + 25,
      version: 9,
    });
    expect(col(changed, 'QUALIFIED').deals[0]!.version).toBe(9);
    expect(col(changed, 'QUALIFIED').total).toBe(col(cols, 'QUALIFIED').total + 100);
    const added = insertDeal(cols, { ...deal, id: 'new' });
    expect(col(added, 'QUALIFIED').deals.at(-1)!.id).toBe('new');
    expect(col(added, 'QUALIFIED').count).toBe(col(cols, 'QUALIFIED').count + 1);
  });
});

describe('drop target from screen boxes', () => {
  const boxes = [
    { stage: 'LEAD' as const, left: 0, right: 184, cards: [{ id: 'a', top: 100, bottom: 176 }] },
    {
      stage: 'QUALIFIED' as const,
      left: 192,
      right: 376,
      cards: [
        { id: 'b', top: 100, bottom: 176 },
        { id: 'c', top: 184, bottom: 260 },
      ],
    },
  ];
  it('picks the column under x and the first card whose middle is below y', () => {
    expect(pickTarget(boxes, 200, 150, 'a')).toEqual({ stage: 'QUALIFIED', before: 'c' });
    expect(pickTarget(boxes, 200, 90, 'a')).toEqual({ stage: 'QUALIFIED', before: 'b' });
    expect(pickTarget(boxes, 200, 400, 'a')).toEqual({ stage: 'QUALIFIED', before: null });
    expect(pickTarget(boxes, 188, 120, 'a')).toBeNull();
  });
  it('skips the dragged card itself', () => {
    expect(pickTarget(boxes, 200, 90, 'b')).toEqual({ stage: 'QUALIFIED', before: 'c' });
  });
});

describe('view in the URL and board filters', () => {
  it('round-trips the view and falls back to the given scope', () => {
    const view = readView(
      { view: 'table', scope: 'TEAM', stale: '1', owner: 'u1', stage: 'WON' },
      'MINE',
    );
    expect(view).toEqual({
      view: 'table',
      scope: 'TEAM',
      stale: true,
      followUpDue: false,
      ownerId: 'u1',
      stage: 'WON',
    });
    expect(readView(viewQuery(view, 'd1'), 'MINE')).toEqual(view);
    expect(viewQuery(view, 'd1').deal).toBe('d1');
    expect(readView({ scope: 'EVERYONE' }, 'MINE').scope).toBe('MINE');
  });
  it('filters cards and recounts each column over what it shows', () => {
    const cols = board();
    const view = { ...readView({}, 'ALL'), ownerId: deals[0]!.owner.id };
    const shown = filterColumns(cols, view);
    for (const c of shown) {
      expect(c.deals.every((d) => d.owner.id === view.ownerId)).toBe(true);
      expect(c.count).toBe(c.deals.length);
      expect(c.total).toBe(c.deals.reduce((a, d) => a + d.amount, 0));
    }
  });
});

describe('deal form', () => {
  it('names each missing or bad field', () => {
    expect(checkForm(emptyForm())).toEqual({
      title: 'Enter a title.',
      amount: 'Enter an amount in pesos, up to two decimals.',
      companyId: 'Choose a company.',
    });
    const long = {
      ...emptyForm(),
      title: 'x'.repeat(121),
      amount: '1',
      company: { type: 'COMPANY' as const, id: 'c', title: 'C' },
    };
    expect(checkForm(long).title).toBe('Use 120 characters or fewer.');
  });
  it('sends centavos, the stage and the owner only when chosen', () => {
    const form = {
      ...emptyForm(),
      title: '  POS  ',
      amount: '50,000.25',
      company: { type: 'COMPANY' as const, id: 'c1', title: 'C' },
    };
    expect(createInput(form)).toEqual({
      title: 'POS',
      amount: 5_000_025,
      companyId: 'c1',
      contactIds: [],
      expectedCloseOn: null,
      stage: 'LEAD',
    });
    expect(createInput({ ...form, ownerId: 'u2' }).ownerId).toBe('u2');
  });
});
