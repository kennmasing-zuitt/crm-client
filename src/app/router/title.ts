import type { Router } from 'vue-router';

import { PRODUCT_NAME } from '../brand';

/** Page name per route, keyed by the matched record's full path. */
const NAMES: Record<string, string> = {
  '/sign-in': 'Sign in',
  '/sign-in/new-password': 'New password',
  '/sign-in/enrol': 'Enrol authenticator',
  '/sign-in/code': 'Verify',
  '/no-access': 'No access',
  '/account': 'Account',
  '/account/activity': 'Activity',
  '/pipeline': 'Pipeline',
  '/campaigns': 'Campaigns',
  '/tickets': 'Tickets',
  '/overview': 'Overview',
  '/admin/accounts': 'Accounts',
  '/admin/accounts/new': 'New account',
  '/admin/accounts/:id': 'Account details',
  '/admin/audit': 'Audit',
  '/:rest(.*)*': 'Page not found',
};

/**
 * "Accounts · CRM". Pages name the page, never the record: a window title outlives the session
 * in browser history and on a shared computer's task bar.
 */
export function titleFor(matchedPaths: string[]): string {
  const deepest = matchedPaths[matchedPaths.length - 1] ?? '';
  const name = NAMES[deepest] ?? NAMES[deepest.replace(/\/$/, '')];
  return name ? `${name} · ${PRODUCT_NAME}` : PRODUCT_NAME;
}

export function installTitles(router: Router): void {
  router.afterEach((to) => {
    document.title = titleFor(to.matched.map((record) => record.path));
  });
}
