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
  fetchDeals: vi.fn(),
  moveDeal: vi.fn(),
}));

const deals = mockDeals('2026-12-31');
const stage = (s: string) => deals.filter((d) => d.stage === s);
const page = (s: string) => ({ items: stage(s), total: stage(s).length, nextCursor: null });
const pipeline = (scope: 'MINE' | 'TEAM' | 'ALL') => ({
  scope,
  columns: (['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION'] as const).map((s) => ({
    stage: s,
    probability: stage(s)[0]!.probability,
    count: stage(s).length,
    total: stage(s).reduce((a, d) => a + d.amount, 0),
    weighted: stage(s).reduce((a, d) => a + d.weighted, 0),
    deals: stage(s),
  })),
});

async function setup() {
  let board!: ReturnType<typeof useBoard>;
  const scope = ref<'MINE' | 'TEAM' | 'ALL'>('TEAM');
  mount(defineComponent({ setup: () => ((board = useBoard(scope, () => 'me')), () => h('div')) }));
  await vi.waitFor(() => expect(board.columns.value.length).toBe(6));
  return { board, scope };
}
const col = (cols: BoardColumn[], s: string) => cols.find((c) => c.stage === s)!;
const ids = (cols: BoardColumn[], s: string) => col(cols, s).deals.map((d) => d.id);

beforeEach(() => {
  vi.mocked(api.fetchPipeline).mockImplementation(async (scope) => pipeline(scope));
  vi.mocked(api.fetchDeals).mockImplementation(async ({ filter }) => page(filter.stage!));
});
afterEach(() => {
  vi.clearAllMocks();
  const { toasts, dismiss } = useToast();
  for (const t of [...toasts.value]) dismiss(t.id);
});

describe('useBoard: optimistic move with rollback', () => {
  it('loads Won and Lost for the scope; Mine asks for my deals only', async () => {
    const { scope } = await setup();
    expect(api.fetchDeals).toHaveBeenCalledWith({ filter: { stage: 'WON' }, first: 50 });
    scope.value = 'MINE';
    await vi.waitFor(() => expect(api.fetchPipeline).toHaveBeenLastCalledWith('MINE'));
    expect(api.fetchDeals).toHaveBeenCalledWith({
      filter: { stage: 'LOST', ownerId: 'me' },
      first: 50,
    });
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
});
