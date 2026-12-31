const clamp = (n: number) => (Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0);
const WHOLE = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 0 });

export interface WeightBarShape {
  /** Bar length as a percent of the available width: the value's share of the largest. */
  lengthPct: number;
  /** Inked part as a percent of the bar: the stage weight. */
  inkPct: number;
}

/** The two lengths of a weight bar, clamped to 0-100; a non-positive max draws no length. */
export function weightBar(value: number, max: number, weightPct: number): WeightBarShape {
  return { lengthPct: max > 0 ? clamp((value / max) * 100) : 0, inkPct: clamp(weightPct) };
}

/** The bar in words for screen readers: "₱4,372,000 of largest ₱5,000,000, weight 10%". */
export function weightBarLabel(
  value: number,
  max: number,
  weightPct: number,
  format: (n: number) => string = (n) => WHOLE.format(n),
): string {
  return `${format(value)} of largest ${format(max)}, weight ${Math.round(clamp(weightPct))}%`;
}
