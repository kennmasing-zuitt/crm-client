#!/usr/bin/env node
// Own only a fresh crm_e2e_<run> database. Never reset or drop an existing database.
import { randomBytes } from 'node:crypto';
import { openSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const server = resolve(process.env.CRM_SERVER_DIR ?? '../crm-server');
const require = createRequire(join(server, 'package.json'));
const mongoose = require('mongoose');
const db = process.env.E2E_DB;
if (!db || !/^crm_e2e_[a-z0-9_]+$/.test(db))
  throw new Error('Expected fresh crm_e2e_<run> database');
const base = new URL(process.env.E2E_MONGO ?? 'mongodb://127.0.0.1:27017');
if (base.pathname !== '' && base.pathname !== '/')
  throw new Error('E2E_MONGO must not name a database');
base.pathname = `/${db}`;
base.searchParams.set('replicaSet', process.env.E2E_RS ?? 'rs0');
base.searchParams.set('directConnection', 'true');
const connection = await mongoose.createConnection(base.href).asPromise();
try {
  const hello = await connection.db.admin().command({ hello: 1 });
  if (hello.setName !== base.searchParams.get('replicaSet'))
    throw new Error('Replica set mismatch');
  if ((await connection.db.listCollections().toArray()).length)
    throw new Error('E2E database is not fresh');
} finally {
  await connection.close();
}
const state = process.env.E2E_STATE_DIR;
if (!state) throw new Error('E2E_STATE_DIR is required');
mkdirSync(state, { recursive: true, mode: 0o700 });
const output = openSync(join(state, 'seed.log'), 'wx', 0o600);
const env = {
  ...process.env,
  NODE_ENV: 'development',
  HOST: '127.0.0.1',
  PORT: process.env.E2E_PORT ?? '4204',
  APP_ORIGIN: process.env.E2E_CLIENT_ORIGIN ?? 'http://localhost:5304',
  MONGO_URI: base.href,
  COOKIE_SECURE: 'false',
  CLIENT_DIST: '',
  TOTP_ENC_KEY: randomBytes(32).toString('base64'),
  SEED_SECRETS_FILE: join(state, 'seed-secrets.txt'),
};
for (const args of [
  ['run', '-s', 'gen'],
  ['run', '-s', 'seed'],
]) {
  const result = spawnSync('npm', args, { cwd: server, env, stdio: ['ignore', output, output] });
  if (result.status !== 0) throw new Error(`E2E ${args.at(-1)} failed; inspect private seed.log`);
}
console.log(`e2e-server: fresh ${db} seeded`);
const child = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
  cwd: server,
  env,
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => process.exit(code ?? 1));
