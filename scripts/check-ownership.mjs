#!/usr/bin/env node
// Fails when a slice branch changes a path outside its globs in OWNERS.json.
// Branch slice/<n>-<name> maps to the OWNERS.json key s<n>-<name>. Slice 0 and non-slice
// branches (main, integration) are not restricted.
// Usage: check-ownership.mjs [--branch <name>] [--files <a,b,c>] [--base <ref>]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

function option(name) {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? undefined : process.argv[at + 1];
}
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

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

const branch = option('branch') ?? git('rev-parse', '--abbrev-ref', 'HEAD');
const match = /^slice\/(\d+)-(.+)$/.exec(branch);
if (!match || match[1] === '0') {
  console.log(`check-ownership: ${branch} is not a restricted slice branch.`);
  process.exit(0);
}
const slice = `s${match[1]}-${match[2]}`;
const owners = JSON.parse(readFileSync('OWNERS.json', 'utf8'));
const globs = owners[slice];
if (!globs) {
  console.error(
    `check-ownership: no entry "${slice}" in OWNERS.json. Known: ${Object.keys(owners).join(', ')}`,
  );
  process.exit(1);
}
const allowed = globs.map(toRegExp);
const base = option('base') ?? 'origin/main';
const listed = option('files');
const files = (listed ?? git('diff', '--name-only', `${base}...HEAD`).replaceAll('\n', ','))
  .split(',')
  .map((path) => path.trim())
  .filter(Boolean);
const outside = files.filter((path) => !allowed.some((pattern) => pattern.test(path)));
if (outside.length) {
  console.error(
    `check-ownership: ${slice} may only change ${globs.join(', ')}. Outside its paths:`,
  );
  for (const path of outside) console.error(`  ${path}`);
  process.exit(1);
}
console.log(`check-ownership: ${files.length} changed files, all owned by ${slice}.`);
