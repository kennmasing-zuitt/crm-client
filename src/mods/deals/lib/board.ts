import type { DealStage, PipelineQuery } from '@/generated/gql/graphql';

import type { Deal } from '../deals.api';
import { STAGE_WEIGHT, STAGES, isClosedStage } from './stages';

// The board as plain data: six columns (four open from `pipeline`, Won and Lost from `deals`).
// Every change returns new arrays, so an optimistic move can be rolled back by keeping the old.
export interface BoardColumn {
  stage: DealStage;
  probability: number;
  count: number;
  total: number;
  weighted: number;
  deals: Deal[];
  /** False when the server holds more deals than the column lists (sums then cover only some). */
  complete: boolean;
}
type OpenColumn = PipelineQuery['pipeline']['columns'][number];
export interface ClosedPage {
  items: Deal[];
  total: number;
}

export const weightedOf = (amount: number, stage: DealStage) =>
  Math.round((amount * STAGE_WEIGHT[stage]) / 100);

const sum = (deals: readonly Deal[], pick: (d: Deal) => number) =>
  deals.reduce((acc, d) => acc + pick(d), 0);

function summed(stage: DealStage, deals: Deal[], count = deals.length): BoardColumn {
  return {
    stage,
    probability: STAGE_WEIGHT[stage],
    count,
    total: sum(deals, (d) => d.amount),
    weighted: sum(deals, (d) => d.weighted),
    deals,
    complete: deals.length >= count,
  };
}

/** Six columns in stage order; Won and Lost list their deals newest stage change first. */
export function buildBoard(open: readonly OpenColumn[], won: ClosedPage, lost: ClosedPage) {
  return STAGES.map((stage): BoardColumn => {
    if (stage === 'WON') return summed(stage, [...won.items], won.total);
    if (stage === 'LOST') return summed(stage, [...lost.items], lost.total);
    const col = open.find((c) => c.stage === stage);
    if (!col) return summed(stage, []);
    const deals = [...col.deals];
    return { ...col, deals, complete: deals.length >= col.count };
  });
}

/** Where a deal sits: its column index and index in that column, or null. */
export function locate(cols: readonly BoardColumn[], id: string) {
  for (const [c, col] of cols.entries()) {
    const d = col.deals.findIndex((deal) => deal.id === id);
    if (d >= 0) return { c, d, deal: col.deals[d]! };
  }
  return null;
}

/** True when dropping `id` at (stage, beforeId) would leave it where it is. */
export function isNoop(
  cols: readonly BoardColumn[],
  id: string,
  stage: DealStage,
  before: string | null,
) {
  const at = locate(cols, id);
  if (!at || cols[at.c]!.stage !== stage) return false;
  if (isClosedStage(stage)) return true;
  const next = cols[at.c]!.deals[at.d + 1]?.id ?? null;
  return before === id || before === next;
}

function shift(col: BoardColumn, deals: Deal[], count: number, total: number, weighted: number) {
  return { ...col, deals, count, total, weighted };
}

/** The deal moved to `stage` before `before` (null = end; Won/Lost = top), sums adjusted. */
export function moveLocal(
  cols: readonly BoardColumn[],
  id: string,
  stage: DealStage,
  before: string | null,
): BoardColumn[] {
  const at = locate(cols, id);
  const to = cols.findIndex((c) => c.stage === stage);
  if (!at || to < 0) return [...cols];
  const closes = isClosedStage(stage);
  const moved: Deal = {
    ...at.deal,
    stage,
    probability: STAGE_WEIGHT[stage],
    weighted: weightedOf(at.deal.amount, stage),
    closedAt: closes ? (at.deal.closedAt ?? new Date().toISOString()) : null,
    ...(stage === 'LOST' ? {} : { lostReason: null, lostNote: null }),
  };
  const next = cols.map((col) => ({ ...col, deals: [...col.deals] }));
  const from = next[at.c]!;
  from.deals.splice(at.d, 1);
  const target = next[to]!;
  const found = before ? target.deals.findIndex((d) => d.id === before) : -1;
  const index = isClosedStage(stage) ? 0 : found >= 0 ? found : target.deals.length;
  target.deals.splice(index, 0, moved);
  if (at.c === to) return next;
  next[at.c] = shift(
    from,
    from.deals,
    from.count - 1,
    from.total - at.deal.amount,
    from.weighted - at.deal.weighted,
  );
  next[to] = shift(
    target,
    target.deals,
    target.count + 1,
    target.total + moved.amount,
    target.weighted + moved.weighted,
  );
  return next;
}

/** The server's copy of a deal in place of ours (same column, or moved to the server's stage). */
export function replaceDeal(cols: readonly BoardColumn[], deal: Deal): BoardColumn[] {
  const at = locate(cols, deal.id);
  if (!at) return [...cols];
  const placed =
    at.deal.stage === deal.stage ? [...cols] : moveLocal(cols, deal.id, deal.stage, null);
  return placed.map((col) => {
    const i = col.deals.findIndex((d) => d.id === deal.id);
    if (i < 0) return col;
    const old = col.deals[i]!;
    const deals = col.deals.map((d) => (d.id === deal.id ? deal : d));
    return {
      ...col,
      deals,
      total: col.total - old.amount + deal.amount,
      weighted: col.weighted - old.weighted + deal.weighted,
    };
  });
}

/** A new deal at the end of its column. */
export function insertDeal(cols: readonly BoardColumn[], deal: Deal): BoardColumn[] {
  return cols.map((col) =>
    col.stage !== deal.stage
      ? col
      : shift(
          col,
          [...col.deals, deal],
          col.count + 1,
          col.total + deal.amount,
          col.weighted + deal.weighted,
        ),
  );
}
