const clamp = (n: number) => (Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0);

export interface ForecastBarShape {
  /** Track length, percent of the available width: expected's share of the scale. */
  lengthPct: number;
  /** Solid part, percent of the track: won's share of expected. */
  inkPct: number;
  /** Tick position, percent of the available width; null when there is no previous value. */
  tickPct: number | null;
}

/** The three lengths of a forecast bar on a shared scale `max`, clamped to 0-100. */
export function forecastBar(
  expected: number,
  won: number,
  previous: number | null | undefined,
  max: number,
): ForecastBarShape {
  const scale = (n: number) => (max > 0 ? clamp((n / max) * 100) : 0);
  return {
    lengthPct: scale(expected),
    inkPct: expected > 0 ? clamp((won / expected) * 100) : 0,
    tickPct: previous === null || previous === undefined ? null : scale(previous),
  };
}

/** The bar in words: "₱1,200,000.00 won of ₱2,000,000.00 expected, Jul won ₱900,000.00". */
export function forecastBarLabel(
  expected: number,
  won: number,
  previous: number | null | undefined,
  compare: string,
  format: (n: number) => string,
): string {
  const base = `${format(won)} won of ${format(expected)} expected`;
  return previous === null || previous === undefined
    ? base
    : `${base}, ${compare} won ${format(previous)}`;
}
