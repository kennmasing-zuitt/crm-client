import { reactive, readonly } from 'vue';

// The count slot at the right end of each nav item (DECISIONS 17, a1 Ledger Strict). A module
// sets the count of its own nav entry from data it has already loaded for the reader (so the
// figure is always within the reader's scope); an entry with no count shows only its label.

const counts = reactive(new Map<string, number>());

/** Counts by nav path, read-only for the shell. */
export const navCounts: ReadonlyMap<string, number> = readonly(counts) as ReadonlyMap<
  string,
  number
>;

/** Show `count` beside the nav entry at `to`; `null` removes it. */
export function setNavCount(to: string, count: number | null): void {
  if (count === null || !Number.isFinite(count) || count < 0) counts.delete(to);
  else counts.set(to, Math.trunc(count));
}

/** Drop every count (on sign-out, so the next reader never sees the last reader's figures). */
export function clearNavCounts(): void {
  counts.clear();
}
