#!/usr/bin/env node
// Vendored server SDL. `pull <serverDir>` copies it into contract/; `check <serverDir>` fails on any difference.
// Sources: <serverDir>/src/core/graphql/*.graphql and <serverDir>/src/mods/*/*.graphql, flat by file name.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const [, , mode, serverArg = '../crm-server'] = process.argv;
const serverDir = resolve(serverArg);
const contractDir = resolve('contract');

function graphqlFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.graphql'))
    .map((name) => join(dir, name));
}

function serverFiles() {
  const mods = join(serverDir, 'src', 'mods');
  const perModule = existsSync(mods)
    ? readdirSync(mods, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .flatMap((entry) => graphqlFiles(join(mods, entry.name)))
    : [];
  const found = [...graphqlFiles(join(serverDir, 'src', 'core', 'graphql')), ...perModule];
  return new Map(found.map((path) => [basename(path), readFileSync(path, 'utf8')]));
}

function fail(message) {
  console.error(`contract: ${message}`);
  process.exit(1);
}

if (mode !== 'pull' && mode !== 'check') fail('usage: contract.mjs <pull|check> [serverDir]');
const server = serverFiles();
if (server.size === 0) fail(`no .graphql files under ${serverDir}/src (set CRM_SERVER_DIR)`);
const local = new Map(
  graphqlFiles(contractDir).map((path) => [basename(path), readFileSync(path, 'utf8')]),
);

if (mode === 'pull') {
  mkdirSync(contractDir, { recursive: true });
  for (const name of local.keys()) if (!server.has(name)) rmSync(join(contractDir, name));
  for (const [name, text] of server) writeFileSync(join(contractDir, name), text);
  console.log(`contract: pulled ${server.size} files from ${serverDir}`);
} else {
  const problems = [];
  for (const [name, text] of server) {
    if (!local.has(name)) problems.push(`${name}: missing in contract/`);
    else if (local.get(name) !== text) problems.push(`${name}: differs from the server`);
  }
  for (const name of local.keys()) {
    if (!server.has(name)) problems.push(`${name}: not on the server`);
  }
  if (problems.length) fail(`out of date. Run npm run contract:pull.\n  ${problems.join('\n  ')}`);
  console.log(`contract: ${server.size} files match ${serverDir}`);
}
