import { describe, expect, it } from 'vitest';

import { deltaOf } from './lib/delta';
import { changePct, count, percent, pesos, pesosWhole } from './lib/figures';
import { forecastBar, forecastBarLabel } from './lib/forecastBar';
import {
  monthLabel,
  monthsOf,
  periodEnd,
  periodLabel,
  periodOptions,
  periodStart,
  shiftPeriod,
} from './lib/periods';

describe('periods (Manila calendar dates, the server boundaries)', () => {
  it('finds the quarter, month and ISO week that contain a day', () => {
    expect(periodStart('QUARTER', '2026-12-31')).toBe('2026-10-01');
    expect(periodStart('QUARTER', '2027-01-01')).toBe('2027-01-01');
    expect(periodStart('MONTH', '2026-02-28')).toBe('2026-02-01');
    // 31 Dec 2026 is a Thursday: its week starts Monday 28 Dec.
    expect(periodStart('WEEK', '2026-12-31')).toBe('2026-12-28');
    expect(periodStart('WEEK', '2027-01-03')).toBe('2026-12-28');
  });

  it('ends a period on its last day, leap years included', () => {
    expect(periodEnd('QUARTER', '2026-10-01')).toBe('2026-12-31');
    expect(periodEnd('MONTH', '2028-02-01')).toBe('2028-02-29');
    expect(periodEnd('MONTH', '2027-02-01')).toBe('2027-02-28');
    expect(periodEnd('WEEK', '2026-12-28')).toBe('2027-01-03');
  });

  it('steps across year ends in both directions', () => {
    expect(shiftPeriod('QUARTER', '2026-11-15', -1)).toBe('2026-07-01');
    expect(shiftPeriod('QUARTER', '2026-11-15', 1)).toBe('2027-01-01');
    expect(shiftPeriod('QUARTER', '2027-02-10', -1)).toBe('2026-10-01');
    expect(shiftPeriod('MONTH', '2027-01-20', -1)).toBe('2026-12-01');
    expect(shiftPeriod('WEEK', '2027-01-01', -1)).toBe('2026-12-21');
  });

  it('names periods and lists the months of a quarter', () => {
    expect(periodLabel('QUARTER', '2026-10-01')).toBe('Q4 2026');
    expect(periodLabel('MONTH', '2026-12-01')).toBe('Dec 2026');
    expect(periodLabel('WEEK', '2026-12-28')).toBe('Week of 28 Dec 2026');
    expect(monthsOf('QUARTER', '2026-10-01')).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(monthsOf('MONTH', '2026-12-01')).toEqual(['2026-12']);
    expect(monthLabel('2027-01')).toBe('Jan 2027');
  });

  it('offers next, this and the four periods before, newest first', () => {
    expect(periodOptions('QUARTER', '2026-12-31').map((o) => o.label)).toEqual([
      'Q1 2027',
      'Q4 2026',
      'Q3 2026',
      'Q2 2026',
      'Q1 2026',
      'Q4 2025',
    ]);
  });
});

describe('figures (integer centavos, exact)', () => {
  it('writes centavos with integer math and peso grouping', () => {
    expect(pesos(1_234_567)).toBe('₱12,345.67');
    expect(pesos(5)).toBe('₱0.05');
    expect(pesos(500_000_000_00)).toBe('₱500,000,000.00');
    expect(pesos(-150)).toBe('−₱1.50');
    // 0.1 + 0.2 style drift never shows: 9007199254740 centavos stays exact.
    expect(pesos(9_007_199_254_740)).toBe('₱90,071,992,547.40');
    expect(pesosWhole(2_487_900_050)).toBe('₱24,879,001');
  });

  it('counts, percents and the change against the previous value', () => {
    expect(count(1284)).toBe('1,284');
    expect(percent(93.75)).toBe('93.8%');
    expect(changePct(110, 100)).toBe(10);
    expect(changePct(90, 120)).toBe(-25);
    expect(changePct(1, 3)).toBe(-66.7);
    expect(changePct(5, 0)).toBeNull();
    expect(changePct(5, null)).toBeNull();
  });
});

describe('delta (status = word + colour)', () => {
  it('says up or down in words, green for good news and red for bad', () => {
    expect(deltaOf(12.4)).toEqual({ text: 'Up 12.4%', tone: 'success' });
    expect(deltaOf(-5.6)).toEqual({ text: 'Down 5.6%', tone: 'danger' });
    expect(deltaOf(0)).toEqual({ text: 'No change', tone: 'closed' });
  });

  it('gives workload metrics no good/bad colour', () => {
    expect(deltaOf(15.4, 'neutral')).toEqual({ text: 'Up 15.4%', tone: 'neutral' });
  });

  it('separates "nothing to compare" from "equal"', () => {
    expect(deltaOf(null)).toEqual({ text: 'No previous', tone: 'closed' });
    expect(deltaOf(null, 'up-good', true)).toEqual({ text: 'No change', tone: 'closed' });
  });
});

describe('forecast bar (WINNER graft 1)', () => {
  it('outlines expected on the shared scale, fills the won share, ticks the previous', () => {
    expect(forecastBar(500, 250, 400, 1000)).toEqual({ lengthPct: 50, inkPct: 50, tickPct: 40 });
    expect(forecastBar(0, 0, null, 1000)).toEqual({ lengthPct: 0, inkPct: 0, tickPct: null });
  });

  it('clamps out-of-range values and survives an empty scale', () => {
    expect(forecastBar(1500, 2000, 3000, 1000)).toEqual({
      lengthPct: 100,
      inkPct: 100,
      tickPct: 100,
    });
    expect(forecastBar(10, 5, 1, 0)).toEqual({ lengthPct: 0, inkPct: 50, tickPct: 0 });
  });

  it('says what it shows to screen readers', () => {
    expect(forecastBarLabel(200_00, 50_00, 80_00, 'Jul', pesos)).toBe(
      '₱50.00 won of ₱200.00 expected, Jul won ₱80.00',
    );
    expect(forecastBarLabel(200_00, 50_00, null, 'Jul', pesos)).toBe(
      '₱50.00 won of ₱200.00 expected',
    );
  });
});
