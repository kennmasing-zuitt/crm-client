import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import js from '@eslint/js';
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

import { rulesFor, selectors } from './eslint.rules.js';

// Module folders, read from disk: each one gets its own import boundary below.
const modsDir = join(import.meta.dirname, 'src', 'mods');
const MODS = existsSync(modsDir)
  ? readdirSync(modsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  : [];
const ENV_FILES = [
  'src/lib/config/env.ts',
  // The DEV guard must surround dynamic imports for Vite to omit mock chunks.
  'src/app/mockMode.ts',
  'vite.config.ts',
  'playwright.config.ts',
  'playwright.smoke.config.ts',
  'e2e/support/env.ts',
];

/** One folder's rules, plus the same rules with the test bans for its *.test.ts files. */
function place(files, flags) {
  const tests = files.map((glob) => (glob.endsWith('/**') ? `${glob}/*.test.ts` : glob));
  return [
    { files, rules: rulesFor(flags) },
    {
      files: tests.filter((glob) => glob.endsWith('.test.ts')),
      rules: rulesFor({ ...flags, test: true }),
    },
  ].filter((entry) => entry.files.length > 0);
}
const NODE_FILES = ['*.config.*', 'e2e/**', '**/*.cjs', 'scripts/**', 'eslint.rules.js'];

const configs = [
  {
    ignores: [
      'dist',
      'coverage',
      'docs',
      'src/generated',
      'test-results',
      'playwright-report',
      'scripts/fixtures',
    ],
  },
  // Never disable a rule inline: inline directives are ignored, not honoured.
  { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' } },
  js.configs.recommended,
  pluginVue.configs['flat/recommended'],
  vueTsConfigs.recommended,
  { languageOptions: { globals: globals.browser } },
  // Prettier owns template layout; these vue rules only disagree with it.
  {
    files: ['**/*.vue'],
    rules: {
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/multiline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
      'vue/html-indent': 'off',
      'vue/html-closing-bracket-newline': 'off',
    },
  },
  { files: NODE_FILES, languageOptions: { globals: globals.node } },
  // Every file: all rules on. Later entries switch off exactly the families a folder needs.
  ...place(['**/*.{ts,vue,js,mjs}'], {}),
  ...place(['**/*.test.ts'], { test: true }),
  ...place(['src/lib/**', 'src/components/**'], { layer: 'lib' }),
  ...place(['src/lib/http/**'], { layer: 'lib', http: true }),
  ...place(['src/lib/format/**'], { layer: 'lib', dates: true }),
  ...place(['src/app/**', 'src/App.vue', 'src/main.ts', 'src/kit/**'], { layer: 'app' }),
  ...place(['src/app/mockMode.ts'], { layer: 'app', http: true }),
  ...MODS.flatMap((m) => [
    ...place([`src/mods/${m}/**`], { mod: m, roles: m === 'roles' }),
    ...place([`src/mods/${m}/${m}.api.ts`], { mod: m, http: true, roles: m === 'roles' }),
  ]),
  ...place(['e2e/**'], { test: true }),
  ...place(ENV_FILES, { env: true }),
  ...place(['scripts/**', '*.config.*', '**/*.cjs', 'eslint.rules.js'], {
    dates: true,
    env: true,
    tooling: true,
  }),
];

// Warnings fail too (LESSONS §2: lint --max-warnings 0): every rule left at "warn" by a shared
// preset is raised to "error", so `eslint .` exits non-zero on any finding.
function raise(config) {
  if (!config.rules) return config;
  const rules = Object.fromEntries(
    Object.entries(config.rules).map(([name, value]) => {
      if (value === 'warn' || value === 1) return [name, 'error'];
      if (Array.isArray(value) && (value[0] === 'warn' || value[0] === 1)) {
        return [name, ['error', ...value.slice(1)]];
      }
      return [name, value];
    }),
  );
  return { ...config, rules };
}

export { selectors };
export default defineConfigWithVueTs(...configs).map(raise);
