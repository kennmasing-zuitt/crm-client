import { describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import { routes } from './routes';
import { titleFor } from './title';

const all = createRouter({ history: createMemoryHistory(), routes: [...routes] }).getRoutes();

describe('route registry', () => {
  it('names the page, then the product', () => {
    expect(titleFor('Contacts')).toBe('Contacts · CRM');
    expect(titleFor(undefined)).toBe('CRM');
  });

  it('every route except the home redirect has a page title', () => {
    expect(all.filter((r) => r.path !== '/' && !r.meta.title).map((r) => r.path)).toEqual([]);
  });

  it('every app page has a permission key, except the few any signed-in person may open', () => {
    const open = all.filter((r) => r.meta.layout === 'app' && !r.meta.perm).map((r) => r.path);
    expect(open.sort()).toEqual(['/account', '/account/activity', '/no-access']);
  });

  it('every path is registered once and the registry is frozen', () => {
    const paths = all.map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(Object.isFrozen(routes)).toBe(true);
  });
});
