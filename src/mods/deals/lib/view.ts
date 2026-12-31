import type { LocationQuery } from 'vue-router';

import type { DealStage, PipelineScope } from '@/generated/gql/graphql';

import type { BoardColumn } from './board';
import { STAGE_LABEL, asScope, asStage } from './stages';

// What the Pipeline page shows, kept in the URL so a view can be reloaded and shared:
// ?view=table&scope=TEAM&stale=1&due=1&owner=<id>&stage=PROPOSAL&deal=<id>.
export type ViewMode = 'board' | 'table';
export interface DealView {
  view: ViewMode;
  scope: PipelineScope;
  stale: boolean;
  followUpDue: boolean;
  ownerId: string | null;
  /** Table only: one stage. */
  stage: DealStage | null;
}
export type FilterKey = 'stale' | 'followUpDue' | 'ownerId' | 'stage';

const one = (value: LocationQuery[string] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? null;

export function readView(query: LocationQuery, fallback: PipelineScope): DealView {
  return {
    view: one(query.view) === 'table' ? 'table' : 'board',
    scope: asScope(one(query.scope)) ?? fallback,
    stale: one(query.stale) === '1',
    followUpDue: one(query.due) === '1',
    ownerId: one(query.owner) || null,
    stage: asStage(one(query.stage)),
  };
}

export function viewQuery(view: DealView, deal: string | null = null): Record<string, string> {
  const out: Record<string, string> = { scope: view.scope };
  if (view.view === 'table') out.view = 'table';
  if (view.stale) out.stale = '1';
  if (view.followUpDue) out.due = '1';
  if (view.ownerId) out.owner = view.ownerId;
  if (view.stage && view.view === 'table') out.stage = view.stage;
  if (deal) out.deal = deal;
  return out;
}

export const hasBoardFilter = (v: DealView) => v.stale || v.followUpDue || !!v.ownerId;

/** "Field: value" chips for the filter bar. */
export function filterChips(v: DealView, ownerName: (id: string) => string) {
  const chips: { key: FilterKey; label: string }[] = [];
  if (v.stale) chips.push({ key: 'stale', label: 'Stale: yes' });
  if (v.followUpDue) chips.push({ key: 'followUpDue', label: 'Follow-up: due' });
  if (v.ownerId) chips.push({ key: 'ownerId', label: `Owner: ${ownerName(v.ownerId)}` });
  if (v.stage && v.view === 'table')
    chips.push({ key: 'stage', label: `Stage: ${STAGE_LABEL[v.stage]}` });
  return chips;
}

export function clearFilter(v: DealView, key: FilterKey): DealView {
  if (key === 'stale') return { ...v, stale: false };
  if (key === 'followUpDue') return { ...v, followUpDue: false };
  if (key === 'ownerId') return { ...v, ownerId: null };
  return { ...v, stage: null };
}

/** Board columns with only the matching deals; sums recounted over what is shown. */
export function filterColumns(cols: readonly BoardColumn[], v: DealView): BoardColumn[] {
  if (!hasBoardFilter(v)) return [...cols];
  return cols.map((col) => {
    const deals = col.deals.filter(
      (d) =>
        (!v.stale || d.stale) &&
        (!v.followUpDue || d.followUpDue) &&
        (!v.ownerId || d.owner.id === v.ownerId),
    );
    return {
      ...col,
      deals,
      count: deals.length,
      total: deals.reduce((a, d) => a + d.amount, 0),
      weighted: deals.reduce((a, d) => a + d.weighted, 0),
    };
  });
}

/** Open deals only: count, Σ amount, Σ weighted for the facts line. */
export function openTotals(cols: readonly BoardColumn[]) {
  const open = cols.filter((c) => c.stage !== 'WON' && c.stage !== 'LOST');
  return {
    count: open.reduce((a, c) => a + c.count, 0),
    total: open.reduce((a, c) => a + c.total, 0),
    weighted: open.reduce((a, c) => a + c.weighted, 0),
  };
}

/** The largest amount on the board: every weight bar's length is a share of it. */
export const largestAmount = (cols: readonly BoardColumn[]) =>
  cols.reduce((max, c) => c.deals.reduce((m, d) => Math.max(m, d.amount), max), 0);
