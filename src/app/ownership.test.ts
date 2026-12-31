import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

// scripts/check-ownership.mjs against the real OWNERS.json, copied into a throwaway git repo.
const SCRIPT = resolve('scripts/check-ownership.mjs');
const OWNERS = resolve('OWNERS.json');
const repo = mkdtempSync(join(tmpdir(), 'crm-ownership-'));
const git = (...args: string[]) => spawnSync('git', args, { cwd: repo, encoding: 'utf8' });
git('init', '-q');
spawnSync('cp', [OWNERS, join(repo, 'OWNERS.json')]);

function run(...args: string[]) {
  const out = spawnSync('node', [SCRIPT, ...args], { cwd: repo, encoding: 'utf8' });
  return { status: out.status, text: `${out.stdout}${out.stderr}` };
}
const branch = (name: string, files: string[]) => run('--branch', name, '--files', files.join(','));

function track(paths: string[]) {
  for (const path of paths) {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), 'x\n');
  }
  git('add', '-A');
}

describe('check-ownership (fail closed)', () => {
  it('a w4 branch may change only its own globs, naming the file outside', () => {
    expect(
      branch('w4/c-people', ['src/mods/contacts/a.ts', 'src/mods/companies/b.vue']).status,
    ).toBe(0);
    const out = branch('w4/c-people', ['src/mods/contacts/a.ts', 'src/mods/deals/deals.api.ts']);
    expect(out.status).toBe(1);
    expect(out.text).toContain('src/mods/deals/deals.api.ts');
  });

  it.each([
    'src/app/nav.ts',
    'package.json',
    'src/components/ui/LTable.vue',
    'contract/base.graphql',
  ])('a w4 branch may not change the Staff file %s', (path) =>
    expect(branch('w4/c-service', [path]).status).toBe(1),
  );

  it('an unknown w4 key and an unknown branch shape both fail', () => {
    const unknown = branch('w4/c-billing', ['src/mods/contacts/a.ts']);
    expect(unknown.status).toBe(1);
    expect(unknown.text).toContain('c-billing');
    expect(branch('feature/contacts', ['src/mods/contacts/a.ts']).status).toBe(1);
    expect(branch('HEAD', ['src/mods/contacts/a.ts']).status).toBe(1);
  });

  it('main, s0/*, staff/* and scratch/* are not restricted', () => {
    for (const name of ['main', 's0/shell', 'staff/contract-v1.1', 'scratch/c-people']) {
      expect([name, branch(name, ['package.json']).status]).toEqual([name, 0]);
    }
  });

  it('--coverage: every wave-4 module file has one owner, slice-0 modules none', () => {
    track([
      'src/mods/contacts/contacts.api.ts',
      'src/mods/ai/public.ts',
      'src/mods/auth/session.ts',
    ]);
    expect(run('--coverage').status).toBe(0);
    track(['src/mods/billing/billing.api.ts']);
    const out = run('--coverage');
    expect(out.status).toBe(1);
    expect(out.text).toContain('src/mods/billing/billing.api.ts: owned by no key');
  });

  it('--coverage: e2e/<key>/ belongs to its key; slice-0 specs and src/mods root files to Staff', () => {
    git('rm', '-qf', 'src/mods/billing/billing.api.ts');
    track([
      'src/mods/README.md',
      'e2e/01-sign-in.spec.ts',
      'e2e/support/accounts.ts',
      'e2e/c-people/contacts.spec.ts',
      'e2e/c-insights/insights.spec.ts',
    ]);
    expect(run('--coverage').text).toContain('coverage ok');
    expect(branch('w4/c-people', ['e2e/c-people/contacts.spec.ts']).status).toBe(0);
    expect(branch('w4/c-people', ['e2e/c-pipeline/pipeline.spec.ts']).status).toBe(1);
    expect(branch('w4/c-people', ['e2e/01-sign-in.spec.ts']).status).toBe(1);
    track(['e2e/c-billing/x.spec.ts']);
    expect(run('--coverage').status).toBe(0);
  });
});
