import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import js from '@eslint/js';
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

const ENV_MESSAGE = 'Read config through src/lib/config/env.ts (the only place that reads env).';
const ROLE_MESSAGE =
  "Check a permission, never a role: use can('<resource>:<action>') from src/mods/roles/can.ts. Role logic lives only in src/mods/roles.";
const HTTP_MESSAGE =
  "HTTP calls live in src/lib/http (the shared client) or a module's src/mods/<area>/<area>.api.ts. Call that module's api function instead.";
const IMPORT_MESSAGE =
  "Use a literal module path, import('./x'). A computed path hides the dependency from the boundary check.";
const GLOB_MESSAGE =
  'import.meta.glob hides imports from the boundary check. Import each module explicitly.';

const HTTP_LIBS = ['axios', 'graphql-request', '@apollo/client', 'urql', 'ky', 'ofetch'];
const NODE_HTTP = ['http', 'https', 'http2', 'node:http', 'node:https', 'node:http2'];
const GLOBAL_OBJECTS = '/^(globalThis|global|window|self)$/';
const ROLE_NAMES = '/^(role|roles|roleName|roleKind|isAdmin)$/';

const importSelectors = [
  { selector: "ImportExpression:not([source.type='Literal'])", message: IMPORT_MESSAGE },
  {
    selector: "MemberExpression[object.type='MetaProperty'][property.name=/^glob/]",
    message: GLOB_MESSAGE,
  },
];
// Every way to reach env: import.meta.env (dot, bracket, destructuring, aliasing import.meta) and
// process.env (same forms, plus globalThis).
const envSelectors = [
  "MemberExpression[object.type='MetaProperty'][property.name='env']",
  "MemberExpression[object.type='MetaProperty'][property.value='env']",
  "MemberExpression[object.type='MetaProperty'][computed=true][property.type!='Literal']",
  ":not(MemberExpression) > MetaProperty[meta.name='import']",
  "MemberExpression[object.name='process'][property.name='env']",
  "MemberExpression[object.name='process'][property.value='env']",
  "MemberExpression[object.name='process'][computed=true][property.type!='Literal']",
  ":not(MemberExpression, Property[key.name='process'], TSPropertySignature, TSMethodSignature, PropertyDefinition, MethodDefinition) > Identifier[name='process']",
  `MemberExpression[object.name=${GLOBAL_OBJECTS}][property.name='process']`,
  `MemberExpression[object.name=${GLOBAL_OBJECTS}][property.value='process']`,
  `VariableDeclarator[init.name=${GLOBAL_OBJECTS}] > ObjectPattern > Property[key.name='process']`,
].map((selector) => ({ selector, message: ENV_MESSAGE }));
// Role checks: a.role, a['role'], a?.role, and { role } destructuring (script and template).
const roleSelectors = [
  `MemberExpression[property.name=${ROLE_NAMES}]`,
  `MemberExpression[property.value=${ROLE_NAMES}]`,
  `MemberExpression[property.quasis.0.value.cooked=${ROLE_NAMES}]`,
  `ObjectPattern > Property[key.name=${ROLE_NAMES}]`,
  `ObjectPattern > Property[key.value=${ROLE_NAMES}]`,
].map((selector) => ({ selector, message: ROLE_MESSAGE }));
// HTTP calls that bypass the shared client: globalThis/window.fetch and import('axios') & co.
const httpSelectors = [
  `MemberExpression[object.name=${GLOBAL_OBJECTS}][property.name='fetch']`,
  `MemberExpression[object.name=${GLOBAL_OBJECTS}][property.value='fetch']`,
  `VariableDeclarator[init.name=${GLOBAL_OBJECTS}] > ObjectPattern > Property[key.name='fetch']`,
  ...[...HTTP_LIBS, ...NODE_HTTP].map((name) => `ImportExpression[source.value='${name}']`),
].map((selector) => ({ selector, message: HTTP_MESSAGE }));

const syntax = (...groups) => ['error', ...groups.flat()];

// Only src/mods/<area>/<area>.api.ts (file name = its folder) may make HTTP calls of its own.
const modsDir = join(import.meta.dirname, 'src', 'mods');
const apiFiles = existsSync(modsDir)
  ? readdirSync(modsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `src/mods/${entry.name}/${entry.name}.api.ts`)
  : [];

export default defineConfigWithVueTs(
  { ignores: ['dist', 'coverage', 'docs', 'src/generated', 'test-results', 'playwright-report'] },
  // Never disable a rule inline: inline directives are ignored, not honoured.
  { linterOptions: { noInlineConfig: true } },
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
  {
    files: [
      'vite.config.ts',
      'playwright.config.ts',
      'playwright.smoke.config.ts',
      'e2e/**',
      '**/*.cjs',
      'scripts/**',
    ],
    languageOptions: { globals: globals.node },
  },
  {
    rules: {
      'no-restricted-globals': ['error', { name: 'fetch', message: HTTP_MESSAGE }],
      'no-restricted-imports': [
        'error',
        {
          paths: NODE_HTTP.map((name) => ({ name, message: HTTP_MESSAGE })),
          patterns: [{ group: HTTP_LIBS, message: HTTP_MESSAGE }],
        },
      ],
      'no-restricted-syntax': syntax(importSelectors, envSelectors, roleSelectors, httpSelectors),
      // Same role selectors inside <template> expressions, e.g. v-if="user.role === 'admin'".
      'vue/no-restricted-syntax': syntax(roleSelectors),
    },
  },
  // HTTP lives here: the shared client and each module's own <area>.api.ts.
  {
    files: ['src/lib/http/**', ...apiFiles],
    rules: {
      'no-restricted-globals': 'off',
      'no-restricted-imports': 'off',
      'no-restricted-syntax': syntax(importSelectors, envSelectors, roleSelectors),
    },
  },
  // The files that read the environment, named exactly (not their whole folders).
  {
    files: [
      'src/lib/config/env.ts',
      'vite.config.ts',
      'playwright.config.ts',
      'playwright.smoke.config.ts',
      'e2e/support/env.ts',
    ],
    rules: { 'no-restricted-syntax': syntax(importSelectors, roleSelectors, httpSelectors) },
  },
  // Role logic lives here; the env and HTTP rules stay on.
  {
    files: ['src/mods/roles/**'],
    rules: {
      'no-restricted-syntax': syntax(importSelectors, envSelectors, httpSelectors),
      'vue/no-restricted-syntax': 'off',
    },
  },
  // Both exemptions at once: the roles module's own api file.
  {
    files: ['src/mods/roles/roles.api.ts'],
    rules: {
      'no-restricted-globals': 'off',
      'no-restricted-imports': 'off',
      'no-restricted-syntax': syntax(importSelectors, envSelectors),
    },
  },
);
