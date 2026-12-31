// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';

import { useToast } from '@/components/ui';
import { GraphqlError } from '@/lib/errors/graphqlError';

import { useBoard } from './composables/useBoard';
import * as api from './deals.api';
import { mockDeals } from './fixtures/deals.fixture';
import type { BoardColumn } from './lib/board';

vi.mock('./deals.api', () => ({
  fetchPipeline: vi.fn(),
  moveDeal: vi.fn(),
}));

const deals = mockDeals('2026-12-31');
const stage = (s: string) => deals.filter((d) => d.stage === s);
const column = (s: api.Deal['stage']) => ({
  stage: s,
  probability: stage(s)[0]!.probability,
  count: stage(s).length,
  total: stage(s).reduce((a, d) => a + d.amount, 0),
  weighted: stage(s).reduce((a, d) => a + d.weighted, 0),
  deals: stage(s),
});
const pipeline = (scope: 'MINE' | 'TEAM' | 'ALL') => ({
  scope,
  columns: (['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION'] as const).map(column),
  closed: (['WON', 'LOST'] as const).map(column),
});

async function setup() {
  let board!: ReturnType<typeof useBoard>;
  const scope = ref<'MINE' | 'TEAM' | 'ALL'>('TEAM');
  mount(defineComponent({ setup: () => ((board = useBoard(scope)), () => h('div')) }));
  await vi.waitFor(() => expect(board.columns.value.length).toBe(6));
  return { board, scope };
}
const col = (cols: BoardColumn[], s: string) => cols.find((c) => c.stage === s)!;
const ids = (cols: BoardColumn[], s: string) => col(cols, s).deals.map((d) => d.id);

beforeEach(() => {
  vi.mocked(api.fetchPipeline).mockImplementation(async (scope) => pipeline(scope));
});
afterEach(() => {
  vi.clearAllMocks();
  const { toasts, dismiss } = useToast();
  for (const t of [...toasts.value]) dismiss(t.id);
});

describe('useBoard: optimistic move with rollback', () => {
  it('one pipeline read per scope fills all six columns, Won and Lost from closed', async () => {
    const { board, scope } = await setup();
    expect(api.fetchPipeline).toHaveBeenCalledTimes(1);
    expect(api.fetchPipeline).toHaveBeenLastCalledWith('TEAM');
    expect(ids(board.columns.value, 'WON')).toEqual(stage('WON').map((d) => d.id));
    expect(ids(board.columns.value, 'LOST')).toEqual(stage('LOST').map((d) => d.id));
    scope.value = 'MINE';
    await vi.waitFor(() => expect(api.fetchPipeline).toHaveBeenLastCalledWith('MINE'));
    expect(api.fetchPipeline).toHaveBeenCalledTimes(2);
  });

  it('moves at once, sends the version and before id, then shows the server copy', async () => {
    const { board } = await setup();
    const deal = stage('LEAD')[0]!;
    const before = stage('QUALIFIED')[0]!.id;
    let answer!: (d: api.Deal) => void;
    vi.mocked(api.moveDeal).mockReturnValue(new Promise((r) => (answer = r)));
    const done = board.move(deal.id, 'QUALIFIED', before);
    await nextTick();
    expect(ids(board.columns.value, 'QUALIFIED')[0]).toBe(deal.id);
    expect(board.pending.value.has(deal.id)).toBe(true);
    expect(api.moveDeal).toHaveBeenCalledWith({
      id: deal.id,
      stage: 'QUALIFIED',
      beforeId: before,
      expectedVersion: deal.version,
      lostReason: null,
      lostNote: null,
      closedOn: null,
    });
    answer({
      ...deal,
      stage: 'QUALIFIED',
      probability: 25,
      weighted: Math.round(deal.amount / 4),
      version: 2,
    });
    expect(await done).toBe(true);
    expect(col(board.columns.value, 'QUALIFIED').deals[0]!.version).toBe(2);
    expect(useToast().toasts.value.at(-1)).toMatchObject({
      tone: 'success',
      text: `${deal.title} moved to Qualified`,
    });
  });

  it('on a server error puts the card back where it was and toasts the real message', async () => {
    const { board } = await setup();
    const leads = ids(board.columns.value, 'LEAD');
    const totals = col(board.columns.value, 'LEAD').total;
    const deal = stage('LEAD')[1]!;
    vi.mocked(api.moveDeal).mockRejectedValue(
      new GraphqlError([
        { message: 'You can only move deals you own.', extensions: { code: 'FORBIDDEN' } },
      ]),
    );
    expect(await board.move(deal.id, 'PROPOSAL', null)).toBe(false);
    expect(ids(board.columns.value, 'LEAD')).toEqual(leads);
    expect(col(board.columns.value, 'LEAD').total).toBe(totals);
    expect(ids(board.columns.value, 'PROPOSAL')).not.toContain(deal.id);
    expect(useToast().toasts.value.at(-1)).toMatchObject({
      tone: 'error',
      text: 'You can only move deals you own.',
    });
    expect(api.fetchPipeline).toHaveBeenCalledTimes(1);
  });

  it('a stale version rolls back and reloads the board', async () => {
    const { board } = await setup();
    vi.mocked(api.moveDeal).mockRejectedValue(
      new GraphqlError([
        { message: 'This deal changed. Reload.', extensions: { code: 'VERSION_CONFLICT' } },
      ]),
    );
    expect(await board.move(stage('LEAD')[0]!.id, 'WON', null)).toBe(false);
    await vi.waitFor(() => expect(api.fetchPipeline).toHaveBeenCalledTimes(2));
  });

  it('Lost sends the reason and note; a drop that changes nothing sends nothing', async () => {
    const { board } = await setup();
    const deal = stage('NEGOTIATION')[0]!;
    vi.mocked(api.moveDeal).mockResolvedValue({ ...deal, stage: 'LOST' });
    await board.move(deal.id, 'LOST', 'ignored', { reason: 'PRICE', note: 'Cheaper elsewhere' });
    expect(api.moveDeal).toHaveBeenCalledWith(
      expect.objectContaining({
        stage: 'LOST',
        beforeId: null,
        lostReason: 'PRICE',
        lostNote: 'Cheaper elsewhere',
      }),
    );
    const [a, b] = stage('LEAD');
    vi.mocked(api.moveDeal).mockClear();
    expect(await board.move(a!.id, 'LEAD', b!.id)).toBe(true);
    expect(api.moveDeal).not.toHaveBeenCalled();
  });

  it('Won sends the confirmed close date; an open stage never sends one', async () => {
    const { board } = await setup();
    const [deal, other] = stage('PROPOSAL');
    vi.mocked(api.moveDeal).mockResolvedValue({ ...deal!, stage: 'WON' });
    await board.move(deal!.id, 'WON', null, undefined, '2026-12-20');
    expect(api.moveDeal).toHaveBeenLastCalledWith(
      expect.objectContaining({ stage: 'WON', closedOn: '2026-12-20', lostReason: null }),
    );
    vi.mocked(api.moveDeal).mockResolvedValue({ ...other!, stage: 'NEGOTIATION' });
    await board.move(other!.id, 'NEGOTIATION', null, undefined, '2026-12-20');
    expect(api.moveDeal).toHaveBeenLastCalledWith(
      expect.objectContaining({ stage: 'NEGOTIATION', closedOn: null }),
    );
  });
});
