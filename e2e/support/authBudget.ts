import { readState, sleep, writeState } from './state';

// The server allows 10 sign-in step calls a minute from one address (signIn, setNewPassword,
// beginTotpEnrolment, confirmTotpEnrolment, verifyTotp; DEFAULT_LIMITS.authPerIp), counted from
// the first call of a window. The whole suite comes from 127.0.0.1, so it keeps the same count
// and waits for the next window instead of being refused with RATE_LIMITED.
const LIMIT = 10;
const WINDOW_MS = 60_000;
const MARGIN_MS = 2_000;
const FILE = 'auth-budget.json';

interface Budget {
  windowStart: number;
  used: number;
}

/** Call immediately before each action that sends `points` sign-in step calls. */
export async function spendAuth(points = 1): Promise<void> {
  let budget = readState<Budget>(FILE, { windowStart: 0, used: 0 });
  const windowEnd = budget.windowStart + WINDOW_MS + MARGIN_MS;
  if (Date.now() >= windowEnd) {
    budget = { windowStart: Date.now(), used: 0 };
  } else if (budget.used + points > LIMIT) {
    await sleep(windowEnd - Date.now());
    budget = { windowStart: Date.now(), used: 0 };
  }
  budget.used += points;
  writeState(FILE, budget);
}
