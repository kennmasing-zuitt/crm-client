// @vitest-environment happy-dom
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import { GraphqlError } from '@/lib/errors/graphqlError';
import { setSession, type Me } from '@/mods/auth/public';

import { ForecastDoc, TrendsDoc, type ForecastData, type TrendsData } from './analytics.api';
import { analyticsMocks } from './analytics.mocks';
import { monthRows, monthScale, stageRows } from './lib/forecastRows';
import { trendRows } from './lib/trends';
import { contractRunner } from './testing/contractRun';
import ForecastPage from './pages/ForecastPage.vue';
import { analyticsRoutes } from './analytics.routes';
import ReportsPage from './pages/ReportsPage.vue';

const post = contractRunner(analyticsMocks);
async function run<T>(doc: { toString(): string }, variables: Record<string, unknown>) {
  const body = await post<T>(doc, variables);
  expect(body.errors).toBeUndefined();
  return body.data as T;
}
const forecastOf = (variables: Record<string, unknown>) =>
  run<{ forecast: ForecastData }>(ForecastDoc, variables).then((d) => d.forecast);

const api = vi.hoisted(() => ({ pair: vi.fn(), trends: vi.fn() }));
vi.mock('./analytics.api', async (actual) => ({
  ...(await actual<typeof import('./analytics.api')>()),
  fetchForecastPair: api.pair,
  fetchTrends: api.trends,
}));

function signIn(roleKey: Me['roleKey']) {
  setSession({
    stage: 'FULL',
    me: {
      id: `u-${roleKey}`,
      email: 'x@crm.local',
      name: { given: 'Carmela', middle: null, family: 'Bautista', suffix: null, display: 'C B' },
      roleKey,
      roleLabel: roleKey,
      permissions: [],
      lastSignInAt: null,
    },
  } as never);
}
function routerAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
  });
  void router.push(path);
  return router;
}
beforeEach(async () => {
  const current = await forecastOf({ period: 'QUARTER', scope: 'TEAM', on: '2026-10-01' });
  const previous = await forecastOf({ period: 'QUARTER', scope: 'TEAM', on: '2026-07-01' });
  api.pair.mockResolvedValue({ current, previous });
  const trends = await run<{ trends: TrendsData }>(TrendsDoc, {
    period: 'MONTH',
    on: '2026-12-01',
  });
  api.trends.mockResolvedValue(trends.trends);
});
enableAutoUnmount(afterEach);
afterEach(() => vi.clearAllMocks());

describe('analytics mocks answer the contract documents', () => {
  it('forecast totals are the sums of the rows, in whole centavos', async () => {
    const f = await forecastOf({ period: 'QUARTER', scope: 'ALL', on: '2026-11-15' });
    expect([f.start, f.end, f.byMonth.length]).toEqual(['2026-10-01', '2026-12-31', 3]);
    const sum = (rows: { weighted: number }[]) => rows.reduce((t, r) => t + r.weighted, 0);
    expect(sum(f.byStage)).toBe(f.weighted);
    expect(sum(f.byMonth)).toBe(f.weighted);
    expect(f.byStage.every((s) => Number.isInteger(s.total) && Number.isInteger(s.weighted))).toBe(
      true,
    );
  });

  it('trends list all seven metrics in enum order', async () => {
    const { trends } = await run<{ trends: TrendsData }>(TrendsDoc, {
      period: 'WEEK',
      on: '2026-12-31',
    });
    expect(trends.metrics.map((m) => m.metric)).toEqual([
      'WON_REVENUE',
      'DEALS_CREATED',
      'DEALS_WON',
      'ACTIVITIES_LOGGED',
      'TICKETS_OPENED',
      'SLA_MET_RATE',
      'CSAT_AVG',
    ]);
    expect([trends.start, trends.previousStart]).toEqual(['2026-12-28', '2026-12-21']);
  });
});

describe('forecast rows', () => {
  it('pairs each month with the same month of the previous period and closes with a total', async () => {
    const { current, previous } = await api.pair();
    const rows = monthRows(current, previous);
    expect(rows.map((r) => r.label)).toEqual(['Oct 2026', 'Nov 2026', 'Dec 2026', 'Q4 2026']);
    expect(rows[0]!.previousWon).toBe(previous.byMonth[0].won);
    expect(rows[3]!.expected).toBe(current.won + current.weighted);
    expect(monthScale(rows)).toBeGreaterThanOrEqual(rows[0]!.expected);
    const stages = stageRows(current, previous);
    expect(stages.at(-1)).toMatchObject({ label: 'Open stages', total: current.openTotal });
  });

  it('a month period has one row and no total row', async () => {
    const f = await forecastOf({ period: 'MONTH', scope: 'MINE', on: '2026-12-10' });
    expect(monthRows(f, undefined).map((r) => [r.label, r.previousWon])).toEqual([
      ['Dec 2026', null],
    ]);
  });

  it('trend rows write each metric in its unit, "No data" for null', async () => {
    const rows = trendRows(await api.trends());
    expect(rows.find((r) => r.key === 'WON_REVENUE')?.current).toBe('₱18,472,000');
    expect(rows.find((r) => r.key === 'SLA_MET_RATE')?.current).toBe('88.9%');
    expect(rows.find((r) => r.key === 'CSAT_AVG')).toMatchObject({
      current: '4.4 of 5',
      previous: 'No data',
      deltaPct: null,
    });
    expect(rows.find((r) => r.key === 'TICKETS_OPENED')?.direction).toBe('neutral');
  });
});

async function mountForecast(roleKey: Me['roleKey'], path = '/forecast') {
  signIn(roleKey);
  const router = routerAt(path);
  await router.isReady();
  const wrapper = mount(ForecastPage, { global: { plugins: [router] } });
  await flushPromises();
  return { wrapper, router };
}
const scopeButtons = (w: ReturnType<typeof mount>) =>
  w.findAll('[aria-label="Scope"] button').map((b) => b.text());

describe('ForecastPage', () => {
  it('offers a manager Mine and Team, asks for Team first, and draws both tables', async () => {
    const { wrapper } = await mountForecast('SALES_MANAGER');
    expect(scopeButtons(wrapper)).toEqual(['Mine', 'Team']);
    expect(api.pair).toHaveBeenCalledTimes(1);
    expect(api.pair).toHaveBeenLastCalledWith(
      expect.objectContaining({ period: 'QUARTER', scope: 'TEAM' }),
    );
    expect(wrapper.find('h1').text()).toBe('Forecast');
    expect(wrapper.find('.l-heading-facts').text()).toContain('expected by 31 Dec');
    expect(wrapper.findAll('table').map((t) => t.attributes('aria-label'))).toEqual([
      'By month',
      'By stage',
    ]);
    // Three month bars, each with the previous-period tick placed on the shared scale.
    const ticks = wrapper.findAll('[data-tick]');
    expect(ticks).toHaveLength(3);
    expect(ticks[0]!.attributes('style')).toMatch(/left: \d+(\.\d+)?%/);
    expect(wrapper.findAll('[role="img"]')[0]!.attributes('aria-label')).toMatch(
      /^₱[\d,]+\.\d{2} won of ₱[\d,]+\.\d{2} expected, Q3 won ₱/,
    );
  });

  it('shows a rep no scope control and asks for Mine only', async () => {
    const { wrapper } = await mountForecast('SALES_REP');
    expect(scopeButtons(wrapper)).toEqual([]);
    expect(api.pair).toHaveBeenLastCalledWith(expect.objectContaining({ scope: 'MINE' }));
  });

  it('never sends a scope wider than the role holds, even from the URL', async () => {
    await mountForecast('SALES_REP', '/forecast?scope=ALL');
    expect(api.pair).toHaveBeenLastCalledWith(expect.objectContaining({ scope: 'MINE' }));
  });

  it('reads the period from the URL and compares with the period before it', async () => {
    const { wrapper, router } = await mountForecast(
      'SUPER_ADMIN',
      '/forecast?period=MONTH&on=2027-01-20&scope=ALL',
    );
    expect(scopeButtons(wrapper)).toEqual(['Mine', 'Team', 'All']);
    expect(api.pair).toHaveBeenLastCalledWith({
      period: 'MONTH',
      scope: 'ALL',
      on: '2027-01-01',
      previousOn: '2026-12-01',
    });
    await wrapper.findAll('[aria-label="Scope"] button')[0]!.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.query.scope).toBe('MINE');
  });

  it("shows the server's message when the forecast fails", async () => {
    api.pair.mockRejectedValueOnce(
      new GraphqlError([
        { message: 'You do not have access to this.', extensions: { code: 'FORBIDDEN' } },
      ]),
    );
    const { wrapper } = await mountForecast('SALES_MANAGER');
    expect(wrapper.find('[role="alert"]').text()).toBe('You do not have access to this.');
    expect(wrapper.findAll('table')).toHaveLength(0);
  });
});

describe('ReportsPage', () => {
  it('is "Reports" (DECISIONS 20): heading and route; /trends links redirect with their query', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: analyticsRoutes });
    await router.push('/trends?period=MONTH&on=2026-12-15');
    expect(router.currentRoute.value.fullPath).toBe('/reports?period=MONTH&on=2026-12-15');
    expect(router.currentRoute.value.meta.title).toBe('Reports');
    signIn('SALES_MANAGER');
    const wrapper = mount(ReportsPage, { global: { plugins: [router] } });
    await flushPromises();
    expect(wrapper.find('h1').text()).toBe('Reports');
  });

  it('lists the seven trends with this and the previous period and a worded change', async () => {
    signIn('SALES_MANAGER');
    const router = routerAt('/reports?period=MONTH&on=2026-12-15');
    await router.isReady();
    const wrapper = mount(ReportsPage, { global: { plugins: [router] } });
    await flushPromises();
    expect(api.trends).toHaveBeenLastCalledWith({ period: 'MONTH', on: '2026-12-01' });
    const heads = wrapper.findAll('th').map((th) => th.text());
    expect(heads).toEqual(['Metric', 'Dec 2026', 'Nov 2026', 'Change']);
    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(7);
    const won = rows[2]!.findAll('td').map((td) => td.text());
    expect(won).toEqual(['Deals won', '9', '11', 'Down 18.2%']);
    expect(rows[2]!.find('.l-chip').classes()).toContain('l-chip-danger');
    expect(rows[6]!.find('.l-chip').text()).toBe('No previous');
  });
});
