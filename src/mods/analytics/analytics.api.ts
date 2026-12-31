// Every GraphQL document and call of the analytics module lives here (eslint: no HTTP elsewhere).
import { graphql } from '@/generated/gql';
import type { ForecastPeriod, PipelineScope, TrendPeriod } from '@/generated/gql/graphql';
import { gql } from '@/lib/http/client';

export const ForecastDoc = graphql(`
  query Forecast($period: ForecastPeriod!, $scope: PipelineScope, $on: Date) {
    forecast(period: $period, scope: $scope, on: $on) {
      period
      scope
      start
      end
      weighted
      won
      openTotal
      byStage {
        stage
        probability
        count
        total
        weighted
      }
      byMonth {
        month
        weighted
        won
        openTotal
      }
    }
  }
`);

export const TrendsDoc = graphql(`
  query Trends($period: TrendPeriod!, $on: Date) {
    trends(period: $period, on: $on) {
      period
      start
      end
      previousStart
      previousEnd
      metrics {
        metric
        current
        previous
        deltaPct
      }
    }
  }
`);

export interface ForecastArgs {
  period: ForecastPeriod;
  scope: PipelineScope;
  /** A day inside the wanted period (Manila). */
  on: string;
}

export const fetchForecast = (args: ForecastArgs) => gql(ForecastDoc, args).then((d) => d.forecast);

export type ForecastData = Awaited<ReturnType<typeof fetchForecast>>;

/** The chosen period and the one before it (the comparison), fetched together. */
export async function fetchForecastPair(
  args: ForecastArgs & { previousOn: string },
): Promise<{ current: ForecastData; previous: ForecastData }> {
  const { previousOn, ...current } = args;
  const [now, before] = await Promise.all([
    fetchForecast(current),
    fetchForecast({ ...current, on: previousOn }),
  ]);
  return { current: now, previous: before };
}

export const fetchTrends = (args: { period: TrendPeriod; on: string }) =>
  gql(TrendsDoc, args).then((d) => d.trends);

export type TrendsData = Awaited<ReturnType<typeof fetchTrends>>;
