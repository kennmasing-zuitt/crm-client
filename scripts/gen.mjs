#!/usr/bin/env node
// Generated sources (gitignored), from the pulled contract and the modules' documents:
// - src/generated/gql/      graphql-codegen: contract/*.graphql + src/mods/**/*.api.ts
// - src/generated/schema.ts every schema type (Query, Mutation, RecordType...) for mocks
// - src/generated/authz.ts  typed roles, permission keys and scope table (contract/permissions.json)
// - src/generated/sdl.ts    the composed contract SDL as one string, read only by mock mode
// Codegen is skipped when none of its inputs changed since the last run, so pre* hooks stay cheap.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { generateAuthz } from './gen-authz.mjs';

const GENERATED = join('src', 'generated');
const OUT = join(GENERATED, 'gql');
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

function writeIfChanged(path, text) {
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return;
  writeFileSync(path, text);
}

mkdirSync(GENERATED, { recursive: true });
writeIfChanged(join(GENERATED, 'authz.ts'), generateAuthz(join('contract', 'permissions.json')));

const sdlFiles = walk('contract', (name) => name.endsWith('.graphql')).sort();
const sdl = sdlFiles.map((path) => readFileSync(path, 'utf8')).join('\n');
writeIfChanged(
  join(GENERATED, 'sdl.ts'),
  `// Generated from contract/*.graphql by scripts/gen.mjs. Do not edit.\nexport const CONTRACT_SDL = ${JSON.stringify(sdl)};\n`,
);

const inputs = [
  'codegen.ts',
  ...sdlFiles,
  ...walk(join('src', 'mods'), (n) => n.endsWith('.api.ts')),
];
const hash = createHash('sha256');
for (const path of inputs.sort()) hash.update(path).update('\0').update(readFileSync(path));
const digest = hash.digest('hex');

const fresh =
  existsSync(join(OUT, 'graphql.ts')) &&
  existsSync(join(GENERATED, 'schema.ts')) &&
  existsSync(STAMP) &&
  readFileSync(STAMP, 'utf8') === digest;
if (!fresh) {
  execFileSync(join('node_modules', '.bin', 'graphql-codegen'), ['--config', 'codegen.ts'], {
    stdio: 'inherit',
  });
  mkdirSync(OUT, { recursive: true });
  writeFileSync(STAMP, digest);
}
