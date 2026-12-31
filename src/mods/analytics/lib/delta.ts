import { percent } from './figures';

/** Whether a rise is good news (green), bad news (red) or neither (no colour). */
export type Direction = 'up-good' | 'neutral';
export type DeltaTone = 'success' | 'danger' | 'closed' | 'neutral';

export interface Delta {
  /** The change in words: 'Up 12.4%', 'Down 5.6%', 'No change', 'No previous'. */
  text: string;
  tone: DeltaTone;
}

/**
 * A change shown as a word plus a colour (status is never colour alone). `deltaPct` null means
 * the previous period had nothing to compare with; equal current and previous is 'No change'.
 */
export function deltaOf(
  deltaPct: number | null | undefined,
  direction: Direction = 'up-good',
  same = false,
): Delta {
  if (deltaPct === null || deltaPct === undefined) {
    return same ? { text: 'No change', tone: 'closed' } : { text: 'No previous', tone: 'closed' };
  }
  if (deltaPct === 0) return { text: 'No change', tone: 'closed' };
  const up = deltaPct > 0;
  const text = `${up ? 'Up' : 'Down'} ${percent(Math.abs(deltaPct))}`;
  if (direction === 'neutral') return { text, tone: 'neutral' };
  return { text, tone: up ? 'success' : 'danger' };
}
