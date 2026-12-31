import { afterEach, describe, expect, it } from 'vitest';

import { clearNavCounts, navCounts, setNavCount } from './navCounts';

afterEach(() => clearNavCounts());

describe('nav counts', () => {
  it('a module sets, replaces and removes the count of its own entry', () => {
    setNavCount('/contacts', 1284);
    setNavCount('/today', 7.9);
    expect(navCounts.get('/contacts')).toBe(1284);
    expect(navCounts.get('/today')).toBe(7);
    setNavCount('/contacts', null);
    setNavCount('/today', -1);
    expect(navCounts.has('/contacts')).toBe(false);
    expect(navCounts.has('/today')).toBe(false);
  });

  it('sign-out clears every count', () => {
    setNavCount('/contacts', 3);
    setNavCount('/pipeline', 74);
    clearNavCounts();
    expect(navCounts.size).toBe(0);
  });
});
