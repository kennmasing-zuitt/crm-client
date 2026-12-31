// One AI status for every control on screen (dialog, draft buttons, summary panels): setting or
// clearing the key refreshes it once and every control follows. It belongs to the signed-in
// person: a different person (or none) reads it again. It holds the status only, never the key.
import { computed, shallowRef, watch } from 'vue';

import { useSession } from '@/mods/auth/public';
import { useCan } from '@/mods/roles/public';

import { fetchAiStatus, type AiStatus } from '../ai.api';

const status = shallowRef<AiStatus | null>(null);
const failed = shallowRef<string | null>(null);
let owner: string | null = null;
let pending: Promise<void> | null = null;

/** Reads the status from the server (again). Concurrent callers share one request. */
export function refreshAiStatus(): Promise<void> {
  pending ??= fetchAiStatus()
    .then((next) => {
      status.value = next;
      failed.value = null;
    })
    .catch((error: unknown) => {
      status.value = null;
      failed.value = error instanceof Error ? error.message : 'AI status is not available.';
    })
    .finally(() => (pending = null));
  return pending;
}

/** Marks the key as gone without a round trip (the server answered AI_UNAVAILABLE). */
export function markAiUnavailable(): void {
  status.value = { available: false, provider: null, model: null };
}

/**
 * `eager` reads the status as soon as the control mounts (draft button, summary panel); the
 * always-mounted key dialog passes false and reads it when opened. Without ai:use nothing is read.
 */
export function useAiStatus(eager = true) {
  const { me } = useSession();
  const can = useCan();
  watch(
    () => me.value?.id ?? null,
    (id) => {
      if (id === owner && (status.value || pending || !eager)) return;
      if (id !== owner) status.value = null;
      owner = id;
      if (id && eager && can('ai:use')) void refreshAiStatus();
    },
    { immediate: true },
  );
  return {
    status: computed(() => status.value),
    available: computed(() => status.value?.available === true),
    failed: computed(() => failed.value),
    refresh: refreshAiStatus,
  };
}
