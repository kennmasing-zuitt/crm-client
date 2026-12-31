#!/usr/bin/env node
// Runs graphql-codegen (contract/*.graphql + src/mods/**/*.api.ts -> src/generated/gql/).
// Skips the run when no input changed since the last one, so the pre* hooks stay cheap.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join('src', 'generated', 'gql');
const STAMP = join(OUT, '.inputs.sha256');

function walk(dir, keep, found = []) {
  if (!existsSync(dir)) return found;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, keep, found);
    else if (keep(entry.name)) found.push(path);
  }
  return found;
}

const inputs = [
  'codegen.ts',
  ...walk('contract', (name) => name.endsWith('.graphql')),
  ...walk(join('src', 'mods'), (name) => name.endsWith('.api.ts')),
].sort();
const hash = createHash('sha256');
for (const path of inputs) hash.update(path).update('\0').update(readFileSync(path));
const digest = hash.digest('hex');

const fresh =
  existsSync(join(OUT, 'graphql.ts')) &&
  existsSync(STAMP) &&
  readFileSync(STAMP, 'utf8') === digest;
if (!fresh) {
  execFileSync(join('node_modules', '.bin', 'graphql-codegen'), ['--config', 'codegen.ts'], {
    stdio: 'inherit',
  });
  mkdirSync(OUT, { recursive: true });
  writeFileSync(STAMP, digest);
}
