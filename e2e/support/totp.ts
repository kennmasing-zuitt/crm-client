import { createHmac } from 'node:crypto';

import { generate } from 'otplib';

import { e2eEnv } from './env';
import { readState, sleep, writeState } from './state';

const STEP_MS = 30_000;
// A code typed this close to the end of its 30 seconds could reach the server too late.
const SAFE_MS = 4_000;
const FILE = 'totp-steps.json';
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Authenticator secret of a seeded demo account, derived exactly as the server seed derives it
 * (crm-server src/shared/seed/demo.ts): base32(HMAC-SHA256(SEED_TOTP_ROOT, email))[0..32].
 */
export function demoSecret(email: string): string {
  const bytes = createHmac('sha256', e2eEnv.totpRoot)
    .update(email.trim().toLowerCase(), 'utf8')
    .digest();
  let bits = '';
  for (const byte of bytes) bits += byte.toString(2).padStart(8, '0');
  let out = '';
  for (let i = 0; i < bits.length; i += 5)
    out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  return out.slice(0, 32);
}

/**
 * The current code of `secret`. The server accepts each 30-second step once for each account, so
 * when this run already used the current step for `account` it waits for the next one.
 */
export async function nextCode(account: string, secret: string): Promise<string> {
  for (;;) {
    const used = readState<Record<string, number>>(FILE, {});
    const now = Date.now();
    const step = Math.floor(now / STEP_MS);
    const left = STEP_MS - (now % STEP_MS);
    if (step > (used[account] ?? 0) && left > SAFE_MS) {
      writeState(FILE, { ...used, [account]: step });
      return generate({ secret });
    }
    await sleep(left + 250);
  }
}

export const demoCode = (email: string) => nextCode(email, demoSecret(email));
