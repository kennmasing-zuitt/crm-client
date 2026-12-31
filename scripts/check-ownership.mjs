#!/usr/bin/env node
// Path ownership, fail closed (LESSONS rules 29, SYNTHESIS graft 12).
// - Branch w4/<key>: every changed path must match a glob of OWNERS.json key <key>; an unknown
//   key fails. main, s0/*, staff/* and scratch/* are not restricted (Staff and slice 0).
//   Any other branch name fails: a mis-named branch is never silently unrestricted.
// - --coverage: every tracked file of a wave-4 module matches exactly one key; files of the
//   slice-0 modules (Staff-owned after the freeze) match none.
// Usage: check-ownership.mjs [--branch <name>] [--files <a,b,c>] [--base <ref>] [--coverage]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const STAFF_MODULES = ['roles', 'users', 'auth', 'audit', 'timeline', 'search'];
const UNRESTRICTED = [/^main$/, /^s0\//, /^staff\//, /^scratch\//];

function option(name) {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? undefined : process.argv[at + 1];
}
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
function fail(message) {
  console.error(`check-ownership: ${message}`);
  process.exit(1);
}

function toRegExp(glob) {
  const source = glob
    .split('**')
    .map((part) =>
      part
        .split('*')
        .map((piece) => piece.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
        .join('[^/]*'),
    )
    .join('.*');
  return new RegExp(`^${source}$`);
}

const owners = JSON.parse(readFileSync('OWNERS.json', 'utf8'));
const matchers = Object.fromEntries(
  Object.entries(owners).map(([key, globs]) => [key, globs.map(toRegExp)]),
);
const keysFor = (path) =>
  Object.keys(matchers).filter((key) => matchers[key].some((pattern) => pattern.test(path)));

if (process.argv.includes('--coverage')) {
  const files = git('ls-files', 'src/mods').split('\n').filter(Boolean);
  const problems = [];
  for (const path of files) {
    const mod = path.split('/')[2];
    const keys = keysFor(path);
    const staff = STAFF_MODULES.includes(mod);
    if (staff && keys.length) problems.push(`${path}: slice-0 module owned by ${keys.join(', ')}`);
    if (!staff && keys.length !== 1) {
      problems.push(`${path}: owned by ${keys.length ? keys.join(', ') : 'no key'}`);
    }
  }
  if (problems.length) fail(`coverage:\n  ${problems.join('\n  ')}`);
  console.log(
    `check-ownership: coverage ok, ${files.length} module files, 0 unowned, 0 double-owned.`,
  );
  process.exit(0);
}

// CI checks out a detached HEAD: the branch comes from the PR (GITHUB_HEAD_REF) or the push.
const branch =
  option('branch') ??
  (process.env.GITHUB_HEAD_REF ||
    process.env.GITHUB_REF_NAME ||
    git('rev-parse', '--abbrev-ref', 'HEAD'));
if (UNRESTRICTED.some((pattern) => pattern.test(branch))) {
  console.log(`check-ownership: ${branch} is not restricted (Staff or slice 0).`);
  process.exit(0);
}
const wave = /^w4\/(.+)$/.exec(branch);
if (!wave) fail(`branch "${branch}" is neither w4/<key> nor main, s0/*, staff/*, scratch/*.`);
const key = wave[1];
if (!owners[key]) fail(`no key "${key}" in OWNERS.json. Known: ${Object.keys(owners).join(', ')}`);

const listed = option('files');
const base = option('base') ?? 'origin/main';
const files = (listed ?? git('diff', '--name-only', `${base}...HEAD`).replaceAll('\n', ','))
  .split(',')
  .map((path) => path.trim())
  .filter(Boolean);
const outside = files.filter((path) => !matchers[key].some((pattern) => pattern.test(path)));
if (outside.length) {
  fail(
    `${key} may only change ${owners[key].join(', ')}. Outside its paths:\n  ${outside.join('\n  ')}`,
  );
}
console.log(`check-ownership: ${files.length} changed files, all owned by ${key}.`);
