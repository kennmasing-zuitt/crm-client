import { appendFileSync } from 'node:fs';

import type { BrowserContext } from '@playwright/test';

import { e2eEnv } from './env';
import { readState, sleep, statePath, writeState } from './state';

// The server allows 600 /graphql requests a minute from one address (DEFAULT_LIMITS.global, a
// window that starts at the first request). The whole suite comes from 127.0.0.1, so every page's
// requests share that count: a fast run of record pages passes it and gets RATE_LIMITED. Each
// request first takes a slot: at most LIMIT in any rolling WINDOW_MS, so any 60 s span holds at
// most 9 x 61 = 549 page requests, and a wait is under a second (a long stall would break the
// specs' 15 s action timeouts). Direct `page.request` calls from specs are few and fit in the
// margin. The slots live in the state folder, so a worker restart keeps them.
const LIMIT = 9;
const WINDOW_MS = 1_000;
const FILE = 'graphql-budget.json';
const WAITS = 'graphql-waits.json';

/** Takes one request slot, waiting for the oldest to leave the window when none is free. */
export async function spendRequest(): Promise<void> {
  for (;;) {
    const now = Date.now();
    const slots = readState<number[]>(FILE, []).filter((at) => now - at < WINDOW_MS);
    if (slots.length < LIMIT) {
      slots.push(now);
      writeState(FILE, slots);
      return;
    }
    const wait = slots[0]! + WINDOW_MS - now + 5;
    const waits = readState<{ count: number; ms: number }>(WAITS, { count: 0, ms: 0 });
    writeState(WAITS, { count: waits.count + 1, ms: waits.ms + wait });
    await sleep(wait);
  }
}

/** Every /graphql request of this browser context goes through the budget first. */
export async function throttleGraphql(context: BrowserContext): Promise<void> {
  await context.route('**/graphql', async (route) => {
    await spendRequest();
    // E2E_GRAPHQL_LOG=1: one line per request (time, operation, page path) for a request audit.
    if (e2eEnv.graphqlLog) {
      const request = route.request();
      const operation = /(query|mutation)\s+(\w+)/.exec(request.postData() ?? '')?.[2] ?? '?';
      let page = '?';
      try {
        page = new URL(request.frame().url()).pathname;
      } catch {
        // A request without a frame (service worker) keeps "?".
      }
      const line = JSON.stringify({ at: Date.now(), operation, page });
      appendFileSync(statePath('graphql-log.ndjson'), `${line}\n`, { mode: 0o600 });
    }
    await route.continue();
  });
}
