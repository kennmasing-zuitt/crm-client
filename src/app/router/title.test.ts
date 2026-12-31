import { describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import { routes } from './routes';
import { titleFor } from './title';

describe('titleFor', () => {
  it('names the page, then the product', () => {
    expect(titleFor(['/admin/accounts'])).toBe('Accounts · CRM');
    expect(titleFor(['/sign-in/code'])).toBe('Verify · CRM');
  });
  it('never names the record on a detail page', () => {
    expect(titleFor(['/admin/accounts/:id'])).toBe('Account details · CRM');
  });
  it('falls back to the product alone', () => {
    expect(titleFor([])).toBe('CRM');
    expect(titleFor(['/somewhere/new'])).toBe('CRM');
  });
  it('has a name for every registered route except the home redirect', () => {
    const unnamed = createRouter({ history: createMemoryHistory(), routes })
      .getRoutes()
      .filter((record) => record.path !== '/' && titleFor([record.path]) === 'CRM')
      .map((record) => record.path);
    expect(unnamed).toEqual([]);
  });
});
