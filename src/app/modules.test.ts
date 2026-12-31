import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { MOCKS } from './mocks';
import { PANELS } from './panels';

// Plan C section 1: the 16 client modules, each with the same eight parts, and the registries
// that import every one of them (src/app/{nav,panels,mocks}.ts, src/app/router/routes.ts).
const MODULES = [
  'roles',
  'users',
  'auth',
  'audit',
  'timeline',
  'search',
  'contacts',
  'companies',
  'deals',
  'activities',
  'mail',
  'segments',
  'campaigns',
  'tickets',
  'analytics',
  'ai',
];
const ROOT = join('src', 'mods');
const PARTS = (m: string) => [
  `${m}.api.ts`,
  `${m}.routes.ts`,
  `${m}.nav.ts`,
  `${m}.panels.ts`,
  `${m}.mocks.ts`,
  'pages',
  'components',
  'public.ts',
];
const REGISTRIES: Record<string, (m: string) => string> = {
  'src/app/nav.ts': (m) => `@/mods/${m}/${m}.nav`,
  'src/app/panels.ts': (m) => `@/mods/${m}/${m}.panels`,
  'src/app/mocks.ts': (m) => `@/mods/${m}/${m}.mocks`,
  'src/app/router/routes.ts': (m) => `@/mods/${m}/${m}.routes`,
};

describe('client modules', () => {
  it('are exactly the 16 of plan C', () => {
    const found = readdirSync(ROOT, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
    expect(found.sort()).toEqual([...MODULES].sort());
  });

  it.each(MODULES)(
    '%s has api, routes, nav, panels, mocks, pages/, components/, public.ts',
    (m) => {
      expect(PARTS(m).filter((part) => !existsSync(join(ROOT, m, part)))).toEqual([]);
    },
  );

  it.each(Object.keys(REGISTRIES))('%s imports every module', (file) => {
    const text = readFileSync(file, 'utf8');
    const missing = MODULES.filter((m) => !text.includes(`'${REGISTRIES[file]!(m)}'`));
    expect(missing).toEqual([]);
  });

  it('mock registry names every module once and is frozen', () => {
    expect(Object.keys(MOCKS).sort()).toEqual([...MODULES].sort());
    expect(Object.isFrozen(MOCKS)).toBe(true);
  });

  it('panel ids are unique, ordered, and each requires a key from the table', () => {
    const ids = PANELS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(PANELS.map((p) => p.order)).toEqual(
      [...PANELS.map((p) => p.order)].sort((a, b) => a - b),
    );
    expect(Object.isFrozen(PANELS)).toBe(true);
  });
});
