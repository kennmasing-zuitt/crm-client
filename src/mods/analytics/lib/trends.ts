import type { TrendMetric } from '@/generated/gql/graphql';

import type { TrendsData } from '../analytics.api';
import type { Direction } from './delta';
import { count, oneDecimal, percent, pesos } from './figures';

interface MetricDef {
  label: string;
  format: (n: number) => string;
  /** Tickets opened is workload, not a result: its change carries no good/bad colour. */
  direction: Direction;
}

const METRICS: Record<TrendMetric, MetricDef> = {
  WON_REVENUE: { label: 'Won revenue', format: pesos, direction: 'up-good' },
  DEALS_CREATED: { label: 'Deals created', format: count, direction: 'up-good' },
  DEALS_WON: { label: 'Deals won', format: count, direction: 'up-good' },
  ACTIVITIES_LOGGED: { label: 'Activities logged', format: count, direction: 'up-good' },
  TICKETS_OPENED: { label: 'Tickets opened', format: count, direction: 'neutral' },
  SLA_MET_RATE: { label: 'First response within SLA', format: percent, direction: 'up-good' },
  CSAT_AVG: { label: 'CSAT average', format: (n) => `${oneDecimal(n)} of 5`, direction: 'up-good' },
};

export interface TrendRowView {
  key: TrendMetric;
  label: string;
  current: string;
  previous: string;
  deltaPct: number | null;
  same: boolean;
  direction: Direction;
}

const shown = (value: number | null | undefined, format: (n: number) => string) =>
  value === null || value === undefined ? 'No data' : format(value);

/** One table row per metric, in the server's (enum) order. */
export function trendRows(trends: TrendsData): TrendRowView[] {
  return trends.metrics.map((m) => {
    const def = METRICS[m.metric];
    return {
      key: m.metric,
      label: def.label,
      current: shown(m.current, def.format),
      previous: shown(m.previous, def.format),
      deltaPct: m.deltaPct ?? null,
      same: (m.current ?? null) === (m.previous ?? null),
      direction: def.direction,
    };
  });
}
