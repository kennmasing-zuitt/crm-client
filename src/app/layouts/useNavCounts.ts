import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue';
import { useRouter } from 'vue-router';

import type { PermissionKey } from '@/lib/authz/table';
import { setNavCount } from '@/lib/registry/navCounts';
import type { NavEntry } from '@/lib/registry/types';

/** A refresh closer than this to the last one is skipped (a navigation burst is one load). */
export const NAV_COUNT_REFRESH_MS = 30_000;

/**
 * Loads the counts of the visible nav entries that have one (DECISIONS 20: My day and Tickets)
 * after sign-in, when the visible entries change and on navigation, at most every 30 s. A count
 * that fails to load, or is 0, shows no figure; it never blocks the page.
 */
export function useNavCounts(
  entries: Ref<readonly NavEntry[]>,
  can: (key: PermissionKey) => boolean,
  now: () => number = Date.now,
) {
  let last = Number.NEGATIVE_INFINITY;
  let active = true;
  async function refresh(force = false) {
    if (!active || (!force && now() - last < NAV_COUNT_REFRESH_MS)) return;
    last = now();
    await Promise.all(
      entries.value.map(async (entry) => {
        if (!entry.count) return;
        const count = await entry.count(can).catch(() => null);
        // Signed out meanwhile: the next reader must never see this reader's figures.
        if (active) setNavCount(entry.to, count || null);
      }),
    );
  }
  const router = useRouter();
  onMounted(() => void refresh(true));
  watch(
    () => entries.value.map((e) => e.to).join(),
    () => void refresh(true),
  );
  const stop = router.afterEach(() => void refresh());
  onBeforeUnmount(() => {
    active = false;
    stop();
  });
  return { refresh };
}
