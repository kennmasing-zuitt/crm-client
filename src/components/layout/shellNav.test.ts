import { describe, expect, it } from 'vitest';

import { currentNav, initialsOf } from './shellNav';

describe('currentNav', () => {
  const tos = ['/pipeline', '/admin/accounts', '/account', '/account/activity'];

  it('picks the longest matching entry', () => {
    expect(currentNav('/account/activity', tos)).toBe('/account/activity');
    expect(currentNav('/account', tos)).toBe('/account');
  });
  it('matches pages under an entry but not look-alike paths', () => {
    expect(currentNav('/admin/accounts/66f0', tos)).toBe('/admin/accounts');
    expect(currentNav('/pipeline-archive', tos)).toBeUndefined();
  });
  it('has no current entry on an unlisted page', () => {
    expect(currentNav('/no-access', tos)).toBeUndefined();
  });
});

describe('initialsOf', () => {
  it('reads given then family from either name order', () => {
    expect(initialsOf('Antonio Bautista')).toBe('AB');
    expect(initialsOf('Santos, Maria')).toBe('MS');
  });
  it('is empty for an empty name', () => {
    expect(initialsOf('')).toBe('');
  });
});
