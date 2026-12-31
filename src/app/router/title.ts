import type { Router } from 'vue-router';

import { PRODUCT_NAME } from '@/lib/config/brand';

/**
 * "Contacts · CRM", from the deepest matched route's `meta.title`. Pages name the page, never the
 * record: a window title outlives the session in browser history and on a shared task bar.
 */
export function titleFor(title: string | undefined): string {
  return title ? `${title} · ${PRODUCT_NAME}` : PRODUCT_NAME;
}

export function installTitles(router: Router): void {
  router.afterEach((to) => {
    document.title = titleFor(to.matched[to.matched.length - 1]?.meta.title);
  });
}
