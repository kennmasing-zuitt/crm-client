import { getCurrentScope, onScopeDispose } from 'vue';

import type { RecordRefLike } from '@/lib/registry/types';

import type { ActivityRow } from '../activities.api';

// The composer tells the record page it sits on when something was logged (public.ts), so the
// page reloads its facts and timeline. The other direction (a header opening a tab) is the
// `?compose=<kind>` route query (src/components/crm/compose.ts).

export interface LoggedEvent {
  record: RecordRefLike;
  activity: ActivityRow;
}

const listeners = new Set<(event: LoggedEvent) => void>();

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
