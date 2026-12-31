import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

// scripts/check-ownership.mjs against a fixture OWNERS.json (the real one fills up per slice).
const SCRIPT = resolve('scripts/check-ownership.mjs');
const fixture = mkdtempSync(join(tmpdir(), 'ownership-'));
writeFileSync(
  join(fixture, 'OWNERS.json'),
  JSON.stringify({
    's1-contacts': ['src/mods/contacts/**', 'contract/contacts.graphql'],
    's2-deals': ['src/mods/deals/**', 'contract/deals.graphql'],
  }),
);

function check(branch: string, files: string[]) {
  const args = [SCRIPT, '--branch', branch, '--files', files.join(',')];
  const run = spawnSync('node', args, { cwd: fixture, encoding: 'utf8' });
  return { status: run.status, text: `${run.stdout}${run.stderr}` };
}

describe('check-ownership', () => {
  it("accepts a diff inside the slice's own paths", () => {
    const run = check('slice/1-contacts', [
      'src/mods/contacts/pages/ContactListPage.vue',
      'src/mods/contacts/contacts.api.ts',
      'contract/contacts.graphql',
    ]);
    expect(run.status).toBe(0);
  });

  it("rejects a diff that touches another slice's path, naming the file", () => {
    const run = check('slice/1-contacts', [
      'src/mods/contacts/contacts.routes.ts',
      'src/mods/deals/deals.api.ts',
    ]);
    expect(run.status).toBe(1);
    expect(run.text).toContain('src/mods/deals/deals.api.ts');
    expect(run.text).not.toContain('  src/mods/contacts/contacts.routes.ts');
  });

  it.each([
    'src/lib/http/client.ts',
    'package.json',
    'src/app/router/index.ts',
    'contract/base.graphql',
  ])('rejects the frozen shared file %s', (path) => {
    expect(check('slice/2-deals', [path]).status).toBe(1);
  });

  it('rejects a slice branch that OWNERS.json does not know', () => {
    const run = check('slice/7-billing', ['src/mods/contacts/contacts.api.ts']);
    expect(run.status).toBe(1);
    expect(run.text).toContain('s7-billing');
  });

  it('does not restrict slice 0 or non-slice branches', () => {
    expect(check('slice/0-shell', ['package.json']).status).toBe(0);
    expect(check('main', ['package.json']).status).toBe(0);
  });
});
