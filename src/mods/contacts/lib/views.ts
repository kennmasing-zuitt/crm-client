import type { LocationQuery, LocationQueryRaw } from 'vue-router';

import type { ContactFilter, Lifecycle } from '@/generated/schema';

import { isLifecycle } from './display';
import { LIMITS } from './form';

/** Saved views on the heading rule. "Recently active" needs the server sort (report request 1). */
export type ContactView = 'all' | 'mine';
export const VIEWS: readonly { key: ContactView; label: string }[] = [
  { key: 'all', label: 'All contacts' },
  { key: 'mine', label: 'Mine' },
];

/** The list's view and filters, kept in the URL so they can be shared and survive a reload. */
export interface ContactListState {
  view: ContactView;
  q: string;
  lifecycle: Lifecycle | null;
  ownerId: string | null;
  companyId: string | null;
  tag: string | null;
}

const one = (value: LocationQuery[string] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || null;

export function stateFromQuery(query: LocationQuery): ContactListState {
  const lifecycle = one(query.lifecycle);
  return {
    view: one(query.view) === 'mine' ? 'mine' : 'all',
    q: (one(query.q) ?? '').slice(0, LIMITS.search),
    lifecycle: isLifecycle(lifecycle) ? lifecycle : null,
    ownerId: one(query.owner),
    companyId: one(query.company),
    tag: one(query.tag)?.slice(0, LIMITS.tag) ?? null,
  };
}

export function queryFromState(state: ContactListState): LocationQueryRaw {
  const out: LocationQueryRaw = {};
  if (state.view !== 'all') out.view = state.view;
  if (state.q) out.q = state.q;
  if (state.lifecycle) out.lifecycle = state.lifecycle;
  if (state.ownerId) out.owner = state.ownerId;
  if (state.companyId) out.company = state.companyId;
  if (state.tag) out.tag = state.tag;
  return out;
}

/**
 * The server filter of a state. `q` is sent only from 2 characters (the contract's minimum);
 * "Mine" is the reader's own id and wins over an owner filter.
 */
export function filterOf(state: ContactListState, meId: string | null): ContactFilter {
  const q = state.q.trim();
  return {
    q: q.length >= 2 ? q : null,
    lifecycle: state.lifecycle,
    ownerId: state.view === 'mine' ? meId : state.ownerId,
    companyId: state.companyId,
    tag: state.tag,
  };
}
