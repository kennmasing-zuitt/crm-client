import type { LocationQuery, LocationQueryRaw } from 'vue-router';

import type { CompanyFilter, CompanySort, CompanySize, Industry } from '@/generated/schema';

import { isIndustry, isSize } from './display';
import { LIMITS } from './form';

export type CompanyView = 'all' | 'mine' | 'recent';
export const VIEWS: readonly { key: CompanyView; label: string }[] = [
  { key: 'all', label: 'All companies' },
  { key: 'mine', label: 'Mine' },
  { key: 'recent', label: 'Recently active' },
];
const VIEW_KEYS = VIEWS.map((v) => v.key) as readonly string[];
export const isCompanyView = (value: unknown): value is CompanyView =>
  typeof value === 'string' && VIEW_KEYS.includes(value);

/** The list's view and filters, kept in the URL so they can be shared and survive a reload. */
export interface CompanyListState {
  view: CompanyView;
  q: string;
  industry: Industry | null;
  size: CompanySize | null;
  ownerId: string | null;
}

const one = (value: LocationQuery[string] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || null;

export function stateFromQuery(query: LocationQuery): CompanyListState {
  const view = one(query.view);
  const industry = one(query.industry);
  const size = one(query.size);
  return {
    view: isCompanyView(view) ? view : 'all',
    q: (one(query.q) ?? '').slice(0, LIMITS.search),
    industry: isIndustry(industry) ? industry : null,
    size: isSize(size) ? size : null,
    ownerId: one(query.owner),
  };
}

export function queryFromState(state: CompanyListState): LocationQueryRaw {
  const out: LocationQueryRaw = {};
  if (state.view !== 'all') out.view = state.view;
  if (state.q) out.q = state.q;
  if (state.industry) out.industry = state.industry;
  if (state.size) out.size = state.size;
  if (state.ownerId) out.owner = state.ownerId;
  return out;
}

/** `q` is sent only from 2 characters (the contract's minimum); "Mine" wins over an owner filter. */
export function filterOf(state: CompanyListState, meId: string | null): CompanyFilter {
  const q = state.q.trim();
  return {
    q: q.length >= 2 ? q : null,
    industry: state.industry,
    size: state.size,
    ownerId: state.view === 'mine' ? meId : state.ownerId,
  };
}

/** "21–40 of 120" */
export function rangeOf(page: number, size: number, total: number): string {
  if (!total) return '0 of 0';
  const n = (v: number) => v.toLocaleString('en-PH');
  return `${n((page - 1) * size + 1)}–${n(Math.min(page * size, total))} of ${n(total)}`;
}

/** The list order of a view: Recently active is LAST_ACTIVITY_DESC, the others by name. */
export const sortOf = (state: CompanyListState): CompanySort =>
  state.view === 'recent' ? 'LAST_ACTIVITY_DESC' : 'NAME_ASC';
