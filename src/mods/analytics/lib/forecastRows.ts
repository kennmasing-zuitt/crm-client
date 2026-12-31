// The forecast page's two tables, built from the chosen period and the one before it. Pure, so
// the arithmetic is unit-tested without mounting the page.
import type { ForecastData } from '../analytics.api';
import { changePct } from './figures';
import { monthLabel, periodLabel, periodShort } from './periods';

const STAGE_LABELS: Record<string, string> = {
  LEAD: 'Lead',
  QUALIFIED: 'Qualified',
  PROPOSAL: 'Proposal',
  NEGOTIATION: 'Negotiation',
};

export interface MonthRow {
  key: string;
  label: string;
  weighted: number;
  won: number;
  /** Won plus weighted open: what the month should close at. */
  expected: number;
  /** Won in the matching month of the previous period (Oct against Jul); null if none. */
  previousWon: number | null;
  changePct: number | null;
  isTotal: boolean;
}

export interface StageRow {
  key: string;
  label: string;
  probability: number | null;
  count: number;
  total: number;
  weighted: number;
  previousWeighted: number | null;
  changePct: number | null;
  isTotal: boolean;
}

export function monthRows(current: ForecastData, previous: ForecastData | undefined): MonthRow[] {
  const rows = current.byMonth.map((m, i): MonthRow => {
    const previousWon = previous?.byMonth[i]?.won ?? null;
    return {
      key: m.month,
      label: monthLabel(m.month),
      weighted: m.weighted,
      won: m.won,
      expected: m.won + m.weighted,
      previousWon,
      changePct: changePct(m.won, previousWon),
      isTotal: false,
    };
  });
  if (rows.length < 2) return rows;
  const previousWon = previous ? previous.won : null;
  return [
    ...rows,
    {
      key: 'total',
      label: periodLabel(current.period, current.start),
      weighted: current.weighted,
      won: current.won,
      expected: current.won + current.weighted,
      previousWon,
      changePct: changePct(current.won, previousWon),
      isTotal: true,
    },
  ];
}

export function stageRows(current: ForecastData, previous: ForecastData | undefined): StageRow[] {
  const before = new Map(previous?.byStage.map((s) => [s.stage, s.weighted]));
  const rows = current.byStage.map((s): StageRow => {
    const previousWeighted = previous ? (before.get(s.stage) ?? 0) : null;
    return {
      key: s.stage,
      label: STAGE_LABELS[s.stage] ?? s.stage,
      probability: s.probability,
      count: s.count,
      total: s.total,
      weighted: s.weighted,
      previousWeighted,
      changePct: changePct(s.weighted, previousWeighted),
      isTotal: false,
    };
  });
  const previousWeighted = previous ? previous.weighted : null;
  return [
    ...rows,
    {
      key: 'total',
      label: 'Open stages',
      probability: null,
      count: rows.reduce((sum, r) => sum + r.count, 0),
      total: current.openTotal,
      weighted: current.weighted,
      previousWeighted,
      changePct: changePct(current.weighted, previousWeighted),
      isTotal: true,
    },
  ];
}

/** The comparison's column suffix: 'Q3', 'Nov'. */
export const compareName = (previous: ForecastData) => periodShort(previous.period, previous.start);

/** The scale every bar of the month table shares: the largest expected or previous won. */
export function monthScale(rows: readonly MonthRow[]): number {
  return Math.max(
    0,
    ...rows.filter((r) => !r.isTotal).map((r) => Math.max(r.expected, r.previousWon ?? 0)),
  );
}

/** The scale of the stage table's bars: the largest stage total. */
export function stageScale(rows: readonly StageRow[]): number {
  return Math.max(0, ...rows.filter((r) => !r.isTotal).map((r) => r.total));
}
