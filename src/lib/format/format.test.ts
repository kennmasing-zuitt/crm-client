import { describe, expect, it } from 'vitest';

import {
  addDays,
  formatDate,
  formatDateOnly,
  formatDateTime,
  formatDay,
  formatTime,
  manilaDateKey,
  manilaInstant,
} from './dates';
import { displayName, familyFirst, givenNames, initials } from './names';

describe('Manila dates', () => {
  // 23:52 UTC on the 16th is 07:52 on the 17th in Manila.
  const instant = '2026-11-16T23:52:00.000Z';

  it('formats an instant in Asia/Manila whatever the host zone', () => {
    expect(formatDate(instant)).toBe('17 Nov 2026');
    expect(formatTime(instant)).toBe('07:52');
    expect(formatDateTime(instant)).toBe('17 Nov 2026, 07:52');
    expect(formatDay(instant)).toBe('Tue 17 Nov 2026');
    expect(formatDate(new Date(instant))).toBe('17 Nov 2026');
  });

  it('uses a 24-hour clock with midnight as 00', () => {
    expect(formatTime('2026-11-16T16:05:00.000Z')).toBe('00:05');
    expect(formatTime('2026-11-17T09:30:00.000Z')).toBe('17:30');
  });

  it('never shifts a calendar date', () => {
    expect(formatDateOnly('1984-03-09')).toBe('09 Mar 1984');
    expect(formatDateOnly('2026-01-01')).toBe('01 Jan 2026');
  });

  it('returns an empty string for missing or invalid input', () => {
    expect(formatDate(null)).toBe('');
    expect(formatDateTime('not a date')).toBe('');
    expect(formatDateOnly('09/03/1984')).toBe('');
    expect(manilaDateKey('nope')).toBe('');
  });

  it('converts between instants and Manila wall time', () => {
    expect(manilaDateKey(instant)).toBe('2026-11-17');
    expect(manilaInstant('2026-11-17', '08:00')).toBe('2026-11-17T00:00:00.000Z');
    expect(manilaInstant('2026-11-17')).toBe('2026-11-16T16:00:00.000Z');
  });

  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });
});

describe('names', () => {
  const full = { given: 'Maria', middle: 'Lourdes', family: 'Santos', suffix: null, display: '' };
  const junior = { given: 'Jose', middle: null, family: 'Dela Cruz', suffix: 'Jr.' };

  it('builds the natural order, preferring the server display', () => {
    expect(displayName(full)).toBe('Maria Lourdes Santos');
    expect(displayName(junior)).toBe('Jose Dela Cruz Jr.');
    expect(displayName({ ...full, display: 'Dr. Maria L. Santos' })).toBe('Dr. Maria L. Santos');
    expect(displayName(null)).toBe('');
  });

  it('builds the registry order', () => {
    expect(familyFirst(full)).toBe('Santos, Maria Lourdes');
    expect(familyFirst(junior)).toBe('Dela Cruz, Jose Jr.');
  });

  it('gives given names and initials', () => {
    expect(givenNames(full)).toBe('Maria Lourdes');
    expect(givenNames(junior)).toBe('Jose');
    expect(initials(full)).toBe('MS');
    expect(initials({ given: ' ana', family: 'reyes' })).toBe('AR');
  });
});
