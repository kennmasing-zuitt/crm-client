import { GraphQLError } from 'graphql';

import type { DealFilter, PipelineScope } from '@/generated/gql/graphql';
import { addDays, manilaDateKey, manilaInstant } from '@/lib/format/dates';
import { currentSession } from '@/mods/auth/public';

import type { Deal } from '../deals.api';
import { LIMITS, isClosedStage } from '../lib/stages';
import { mockDeals } from './deals.fixture';

// The mock-mode deal store (VITE_API=mock, development only), with the server's rules: derived
// fields at read (stale, followUpDue, nextActivity), version checks, field limits.
let store: Deal[] | null = null;
export const deals = () => (store ??= mockDeals());
export const setDeals = (next: Deal[]) => (store = next);
export const refuse = (code: string, message: string, fields?: { path: string; rule: string }[]) =>
  new GraphQLError(message, { extensions: fields ? { code, fields } : { code } });
const DAY_MS = 86_400_000;
/** Won and Lost on the board: deals closed in the last 90 Manila days, today included. */
export const CLOSED_WINDOW_DAYS = 90;

/** moveDeal's closedOn as the server applies it: today (or none) = now, earlier = 12:00 Manila. */
export function closedInstant(closedOn: unknown, createdAt: string, now: string): string {
  if (closedOn == null) return now;
  const on = String(closedOn);
  const bad = (message: string) =>
    refuse('VALIDATION_ERROR', message, [{ path: 'closedOn', rule: 'invalid' }]);
  if (on > manilaDateKey()) throw bad('Use today or an earlier date.');
  if (on < manilaDateKey(createdAt))
    throw bad('Use a date on or after the day the deal was created.');
  return on === manilaDateKey() ? now : manilaInstant(on, '12:00');
}

/** True when a closed deal's close falls inside the board's window. */
export const inClosedWindow = (d: Deal) =>
  !!d.closedAt && manilaDateKey(d.closedAt) >= addDays(manilaDateKey(), 1 - CLOSED_WINDOW_DAYS);

export function derive(deal: Deal): Deal {
  const today = manilaDateKey();
  const open = !isClosedStage(deal.stage);
  const idleDays = (Date.now() - Date.parse(deal.lastActivityAt)) / DAY_MS;
  const at = open ? deal.followUpOn : null;
  const state = !at ? 'NONE' : at < today ? 'OVERDUE' : at === today ? 'TODAY' : 'FUTURE';
  return {
    ...deal,
    stale: open && idleDays > 7,
    followUpDue: !!at && at <= today,
    nextActivity: { state, at },
  };
}

export function find(id: unknown): Deal {
  const deal = deals().find((d) => d.id === id);
  if (!deal) throw refuse('NOT_FOUND', 'Deal not found.');
  return deal;
}

export function save(id: string, version: number | null, change: Partial<Deal>): Deal {
  const deal = find(id);
  if (version !== null && version !== deal.version)
    throw refuse(
      'VERSION_CONFLICT',
      'This deal was changed by someone else. Reload and try again.',
    );
  const now = new Date().toISOString();
  const next = { ...deal, ...change, version: deal.version + 1, updatedAt: now };
  setDeals(deals().map((d) => (d.id === id ? next : d)));
  return derive(next);
}

export function inScope(scope: PipelineScope) {
  const me = currentSession().me?.id;
  return (d: Deal) => scope !== 'MINE' || d.owner.id === me;
}

export function matches(d: Deal, f: DealFilter): boolean {
  return (
    (!f.stage || d.stage === f.stage) &&
    (!f.ownerId || d.owner.id === f.ownerId) &&
    (!f.companyId || d.companyId === f.companyId) &&
    (!f.contactId || d.contactIds.includes(String(f.contactId))) &&
    (f.stale == null || d.stale === f.stale) &&
    (f.followUpDue == null || d.followUpDue === f.followUpDue)
  );
}

export function checkTitle(title: unknown): string {
  const text = String(title ?? '').trim();
  if (!text || text.length > LIMITS.title)
    throw refuse('VALIDATION_ERROR', `Title must be 1-${LIMITS.title} characters.`);
  return text;
}
