import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { e2eEnv } from './env';

// Small JSON files in the run's state folder. They outlive a worker restart after a failed test,
// so the sign-in budget and the used codes stay true for the whole run.
export const statePath = (name: string) => join(e2eEnv.stateDir, name);

export function readState<T>(name: string, fallback: T): T {
  const path = statePath(name);
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : fallback;
}

export function writeState(name: string, value: unknown): void {
  writeFileSync(statePath(name), JSON.stringify(value), { mode: 0o600 });
}

export const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
