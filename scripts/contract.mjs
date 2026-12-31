#!/usr/bin/env node
// The vendored server contract, copied byte for byte into contract/:
// - <server>/src/core/graphql/*.graphql and <server>/src/mods/*/*.graphql (flat by file name)
// - <server>/contract/{permissions,errors,timeline-kinds}.json (written by the server's `npm run gen`)
// `pull <serverDir>` copies them and records the server commit in contract/SOURCE. It refuses a
// server whose contract files have uncommitted changes: the client builds only against commits.
// `check <serverDir>` fails on any missing, extra or different file (CI: against crm-server main).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';

const JSON_FILES = ['permissions.json', 'errors.json', 'timeline-kinds.json'];
const [, , mode, serverArg = '../crm-server'] = process.argv;
const serverDir = resolve(serverArg);
const contractDir = resolve('contract');

function fail(message) {
  console.error(`contract: ${message}`);
  process.exit(1);
}

function graphqlFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.graphql'))
    .map((name) => join(dir, name));
}

/** name -> absolute path of every contract file on the server. */
function serverFiles() {
  const mods = join(serverDir, 'src', 'mods');
  const perModule = existsSync(mods)
    ? readdirSync(mods, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .flatMap((entry) => graphqlFiles(join(mods, entry.name)))
    : [];
  const sdl = [...graphqlFiles(join(serverDir, 'src', 'core', 'graphql')), ...perModule];
  const found = new Map();
  for (const path of sdl) {
    if (found.has(basename(path))) fail(`two server files are named ${basename(path)}`);
    found.set(basename(path), path);
  }
  for (const name of JSON_FILES) {
    const path = join(serverDir, 'contract', name);
    if (!existsSync(path)) fail(`${path} is missing. Run npm run gen in ${serverDir} first.`);
    found.set(name, path);
  }
  return found;
}

const isContractFile = (name) => name.endsWith('.graphql') || JSON_FILES.includes(name);
const git = (...args) =>
  execFileSync('git', ['-C', serverDir, ...args], { encoding: 'utf8' }).trim();

if (mode !== 'pull' && mode !== 'check') fail('usage: contract.mjs <pull|check> [serverDir]');
const server = serverFiles();
if (![...server.keys()].some((name) => name.endsWith('.graphql'))) {
  fail(`no .graphql files under ${serverDir}/src (set CRM_SERVER_DIR)`);
}
const localNames = existsSync(contractDir) ? readdirSync(contractDir).filter(isContractFile) : [];

if (mode === 'pull') {
  const paths = [...server.values()].map((path) => relative(serverDir, path));
  // JSON outputs may be gitignored on the server; their sources (table.ts, codes.ts, kinds.ts)
  // are tracked, so a dirty source tree is what we refuse.
  const dirty = git('status', '--porcelain', '--', 'src').split('\n').filter(Boolean);
  if (dirty.length && !process.argv.includes('--allow-dirty')) {
    fail(`${serverDir} has uncommitted changes under src/:\n  ${dirty.join('\n  ')}`);
  }
  mkdirSync(contractDir, { recursive: true });
  for (const name of localNames) if (!server.has(name)) rmSync(join(contractDir, name));
  for (const [name, path] of server) writeFileSync(join(contractDir, name), readFileSync(path));
  const commit = git('rev-parse', 'HEAD');
  const subject = git('log', '-1', '--format=%s');
  writeFileSync(join(contractDir, 'SOURCE'), `${commit} ${subject}\n`);
  console.log(`contract: pulled ${server.size} files (${paths.length} paths) from ${commit}`);
} else {
  const problems = [];
  for (const [name, path] of server) {
    const local = join(contractDir, name);
    if (!existsSync(local)) problems.push(`${name}: missing in contract/`);
    else if (!readFileSync(local).equals(readFileSync(path))) problems.push(`${name}: differs`);
  }
  for (const name of localNames) if (!server.has(name)) problems.push(`${name}: not on the server`);
  if (problems.length) fail(`out of date. Run npm run contract:pull.\n  ${problems.join('\n  ')}`);
  const source = existsSync(join(contractDir, 'SOURCE'))
    ? readFileSync(join(contractDir, 'SOURCE'), 'utf8').trim()
    : 'no contract/SOURCE';
  console.log(`contract: ${server.size} files match ${serverDir} (pulled from ${source})`);
}
