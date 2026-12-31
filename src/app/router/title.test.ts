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

  it('every route except the home route and redirects has a page title', () => {
    const untitled = all.filter((r) => !r.meta.home && !r.redirect && !r.meta.title);
    expect(untitled.map((r) => r.path)).toEqual([]);
    expect(all.filter((r) => r.redirect).map((r) => r.path)).toEqual(['/trends']);
  });

  it('every app page has a permission key, except the few any signed-in person may open', () => {
    const open = all.filter((r) => r.meta.layout === 'app' && !r.meta.perm).map((r) => r.path);
    // The not-found page is public too: it only borrows the shell when someone is signed in.
    expect(open.sort()).toEqual(['/:rest(.*)*', '/account', '/account/activity', '/no-access']);
  });

  it('every path is registered once and the registry is frozen', () => {
    const paths = all.map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(Object.isFrozen(routes)).toBe(true);
  });
});
