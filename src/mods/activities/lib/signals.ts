import { getCurrentScope, onScopeDispose, shallowRef, watch } from 'vue';

import type { RecordRefLike } from '@/lib/registry/types';

import type { ActivityRow } from '../activities.api';
import type { ComposerKind } from './compose';

// How a record page talks to the Log composer it hosts (both through public.ts): the header's
// "Log call" asks the composer to open a tab; the composer says when something was logged, so
// the page can reload its timeline and facts.

export interface LogRequest extends RecordRefLike {
  kind: ComposerKind;
  /** Counts up, so asking twice for the same tab still reaches the composer. */
  seq: number;
}
export interface LoggedEvent {
  record: RecordRefLike;
  activity: ActivityRow;
}

const request = shallowRef<LogRequest | null>(null);
const listeners = new Set<(event: LoggedEvent) => void>();
let seq = 0;

/** Opens the composer of `record` on `kind` (default Call) and focuses its first field. */
export function requestLog(record: RecordRefLike, kind: ComposerKind = 'CALL'): void {
  request.value = { type: record.type, id: record.id, kind, seq: ++seq };
}

/** The composer side: `handle` runs for every request aimed at its record. */
export function onLogRequest(
  record: () => RecordRefLike,
  handle: (kind: ComposerKind) => void,
): void {
  watch(request, (next) => {
    const at = record();
    if (next && next.type === at.type && next.id === at.id) handle(next.kind);
  });
}

/** Tells every listener an activity was logged (or a task completed) from `record`. */
export function announceLogged(event: LoggedEvent): void {
  for (const listener of [...listeners]) listener(event);
}

/**
 * Runs `listener` after each activity logged or task completed through this module, until the
 * calling component unmounts. Returns the stop function for use outside a component.
 */
export function onActivityLogged(listener: (event: LoggedEvent) => void): () => void {
  listeners.add(listener);
  const stop = () => void listeners.delete(listener);
  if (getCurrentScope()) onScopeDispose(stop);
  return stop;
}
