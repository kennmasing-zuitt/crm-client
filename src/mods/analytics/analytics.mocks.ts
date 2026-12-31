import type { ModuleMocks } from '@/lib/registry/mocks';

import { monthsOf, periodEnd, periodStart, shiftPeriod, type PeriodKind } from './lib/periods';

// Mock-mode answers (VITE_API=mock, development only). Deterministic figures derived from the
// month and the scope, in integer centavos rounded per deal like the server (plan-C §6), so the
// pages can be walked and screenshotted without a server.
const STAGES = [
  { stage: 'LEAD', probability: 10, deals: [5_372_000_00, 2_150_000_00, 860_500_00] },
  { stage: 'QUALIFIED', probability: 25, deals: [3_400_000_00, 1_275_250_00, 990_000_00] },
  { stage: 'PROPOSAL', probability: 50, deals: [2_835_000_00, 1_120_000_00] },
  { stage: 'NEGOTIATION', probability: 75, deals: [4_150_000_00, 615_330_00] },
] as const;
const SCOPE_SHARE: Record<string, number> = { MINE: 1, TEAM: 3, ALL: 6 };

/** A stable 0..1 number for a text (no Math.random: screenshots must not move). */
function unit(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return (h % 10007) / 10007;
}

function stageFigures(start: string, share: number) {
  return STAGES.map(({ stage, probability, deals }) => {
    const amounts = deals.flatMap((amount, d) =>
      Array.from({ length: share }, (_, i) =>
        Math.round(amount * (0.7 + unit(`${start}${stage}${d}${i}`) * 0.6)),
      ),
    );
    return {
      stage,
      probability,
      count: amounts.length,
      total: amounts.reduce((sum, a) => sum + a, 0),
      weighted: amounts.reduce((sum, a) => sum + Math.round((a * probability) / 100), 0),
    };
  });
}

/** Splits the period's open figures over its months (front-loaded, as close dates bunch). */
function monthFigures(months: string[], weighted: number, openTotal: number, share: number) {
  const parts = months.length === 1 ? [1] : [0.46, 0.33, 0.21];
  let leftW = weighted;
  let leftT = openTotal;
  return months.map((month, i) => {
    const last = i === months.length - 1;
    const w = last ? leftW : Math.round(weighted * parts[i]!);
    const t = last ? leftT : Math.round(openTotal * parts[i]!);
    leftW -= w;
    leftT -= t;
    const won = Math.round((900_000_00 + unit(`${month}won`) * 2_900_000_00) * share);
    return { month, weighted: w, won, openTotal: t };
  });
}

const TODAY = '2026-12-31';
const METRICS = [
  ['WON_REVENUE', 18_472_000_00, 16_430_500_00],
  ['DEALS_CREATED', 42, 38],
  ['DEALS_WON', 9, 11],
  ['ACTIVITIES_LOGGED', 312, 287],
  ['TICKETS_OPENED', 45, 39],
  ['SLA_MET_RATE', 88.9, 92.3],
  ['CSAT_AVG', 4.4, null],
] as const;

export const analyticsMocks: ModuleMocks = {
  Query: {
    forecast: (args) => {
      const period = args.period === 'MONTH' ? 'MONTH' : 'QUARTER';
      const scope = typeof args.scope === 'string' ? args.scope : 'MINE';
      const start = periodStart(period, typeof args.on === 'string' ? args.on : TODAY);
      const share = SCOPE_SHARE[scope] ?? 1;
      const byStage = stageFigures(start, share);
      const weighted = byStage.reduce((sum, s) => sum + s.weighted, 0);
      const openTotal = byStage.reduce((sum, s) => sum + s.total, 0);
      const byMonth = monthFigures(monthsOf(period, start), weighted, openTotal, share);
      return {
        period,
        scope: scope as 'MINE' | 'TEAM' | 'ALL',
        start,
        end: periodEnd(period, start),
        weighted,
        won: byMonth.reduce((sum, m) => sum + m.won, 0),
        openTotal,
        byMonth,
        byStage: byStage as never,
      };
    },
    trends: (args) => {
      const period = (['WEEK', 'MONTH', 'QUARTER'] as const).find((p) => p === args.period);
      const kind: PeriodKind = period ?? 'MONTH';
      const start = periodStart(kind, typeof args.on === 'string' ? args.on : TODAY);
      const previousStart = shiftPeriod(kind, start, -1);
      return {
        period: kind,
        start,
        end: periodEnd(kind, start),
        previousStart,
        previousEnd: periodEnd(kind, previousStart),
        metrics: METRICS.map(([metric, current, previous]) => ({
          metric,
          current,
          previous,
          deltaPct: previous ? Math.round(((current - previous) / previous) * 1000) / 10 : null,
        })),
      };
    },
  },
};
