import type { Page } from '@playwright/test';

// Every GraphQL response a page receives is read; any `errors[]` entry is a failure at the end of
// the test (LESSONS rule 22) unless the test said it expects that code on that page.
interface Seen {
  code: string;
  message: string;
  operation: string;
}
const seen = new WeakMap<Page, Seen[]>();
const allowed = new WeakMap<Page, Set<string>>();

export function watchGraphql(page: Page): void {
  seen.set(page, []);
  page.on('response', async (response) => {
    if (!response.url().endsWith('/graphql')) return;
    let body: { errors?: { message: string; extensions?: { code?: string } }[] };
    try {
      body = (await response.json()) as typeof body;
    } catch {
      return;
    }
    const operation =
      /(query|mutation)\s+(\w+)/.exec(response.request().postData() ?? '')?.[2] ?? '?';
    for (const error of body.errors ?? []) {
      seen
        .get(page)
        ?.push({ code: error.extensions?.code ?? '?', message: error.message, operation });
    }
  });
}

/** This page may receive errors with these codes (e.g. a sign-in test that types a wrong code). */
export function allowGraphqlErrors(page: Page, ...codes: string[]): void {
  const set = allowed.get(page) ?? new Set<string>();
  for (const code of codes) set.add(code);
  allowed.set(page, set);
}

/** The unexpected errors a page received, as "Operation: CODE message" lines. */
export function unexpectedErrors(page: Page): string[] {
  const ok = allowed.get(page) ?? new Set<string>();
  return (seen.get(page) ?? [])
    .filter((error) => !ok.has(error.code))
    .map((error) => `${error.operation}: ${error.code} ${error.message}`);
}
