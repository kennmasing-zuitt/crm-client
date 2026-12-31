// The project's own lint rules, as data: eslint.config.js picks a set per folder with rulesFor().
// Every rule here is proven to fire by scripts/prove-rules.mjs (LESSONS rule 24).

const ROLE_KEYS = [
  'SUPER_ADMIN',
  'REGULAR_ADMIN',
  'SUPPORT_ADMIN',
  'SALES_MANAGER',
  'SALES_REP',
  'MARKETING',
  'SUPPORT_AGENT',
  'VIEWER',
];
const HTTP_LIBS = ['axios', 'graphql-request', '@apollo/client', 'urql', 'ky', 'ofetch'];
const NODE_HTTP = ['http', 'https', 'http2', 'node:http', 'node:https', 'node:http2'];
const GLOBAL_OBJECTS = '/^(globalThis|global|window|self)$/';
const ROLE_NAMES = '/^(role|roles|roleName|roleKind|isAdmin)$/';
const ROLE_LITERAL = `/^(${ROLE_KEYS.join('|')})$/`;

export const MESSAGES = {
  env: 'Read config through src/lib/config/env.ts (the only place that reads env).',
  role: "Check a permission, never a role: useCan()('<resource>:<action>') from src/mods/roles/public.ts. Role names live only in src/mods/roles.",
  http: "HTTP calls live in src/lib/http (the shared client) or a module's src/mods/<area>/<area>.api.ts. Call that module's api function instead.",
  import:
    "Use a literal module path, import('./x'). A computed path hides the dependency from the boundary check.",
  glob: 'import.meta.glob hides imports from the boundary check. Import each module explicitly.',
  dates:
    'Business dates are Asia/Manila: use src/lib/format/dates.ts (manilaDateKey, addDays), never a UTC slice of an ISO string.',
  stub: 'Never assert that a stub is unimplemented (LESSONS rule 16): test real behaviour.',
  serialized:
    'Negative assertions name the field (LESSONS rule 19): never not.toMatch/not.toContain on JSON.stringify(...).',
  mods: 'Import another module only through its public.ts (src/mods/<m>/public.ts).',
  app: 'The app reads a module only through its public.ts or its registry files (<m>.nav/.routes/.panels/.mocks.ts).',
  layer:
    'src/lib and src/components are app-wide: they never import a feature module or the app shell.',
};

const sel = (message, list) => list.map((selector) => ({ selector, message }));

export const selectors = {
  import: [
    { selector: "ImportExpression:not([source.type='Literal'])", message: MESSAGES.import },
    {
      selector: "MemberExpression[object.type='MetaProperty'][property.name=/^glob/]",
      message: MESSAGES.glob,
    },
  ],
  env: sel(MESSAGES.env, [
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
  ]),
  // a.role, a['role'], a?.role, { role } destructuring (script and template).
  role: sel(MESSAGES.role, [
    `MemberExpression[property.name=${ROLE_NAMES}]`,
    `MemberExpression[property.value=${ROLE_NAMES}]`,
    `MemberExpression[property.quasis.0.value.cooked=${ROLE_NAMES}]`,
    `ObjectPattern > Property[key.name=${ROLE_NAMES}]`,
    `ObjectPattern > Property[key.value=${ROLE_NAMES}]`,
  ]),
  // 'SALES_REP' and friends as values: role names live in src/mods/roles (LESSONS rule 11).
  roleLiteral: sel(MESSAGES.role, [
    `Literal[value=${ROLE_LITERAL}]`,
    `TemplateElement[value.cooked=${ROLE_LITERAL}]`,
  ]),
  http: sel(MESSAGES.http, [
    `MemberExpression[object.name=${GLOBAL_OBJECTS}][property.name='fetch']`,
    `MemberExpression[object.name=${GLOBAL_OBJECTS}][property.value='fetch']`,
    `VariableDeclarator[init.name=${GLOBAL_OBJECTS}] > ObjectPattern > Property[key.name='fetch']`,
    ...[...HTTP_LIBS, ...NODE_HTTP].map((name) => `ImportExpression[source.value='${name}']`),
  ]),
  // LESSONS rule 17: x.slice(0, 10) of a date string, toISOString().split('T').
  dates: sel(MESSAGES.dates, [
    "CallExpression[callee.property.name='slice'][arguments.length=2][arguments.0.value=0][arguments.1.value=10]",
    "CallExpression[callee.property.name='substring'][arguments.length=2][arguments.0.value=0][arguments.1.value=10]",
    "CallExpression[callee.property.name='split'][callee.object.callee.property.name='toISOString']",
  ]),
  test: [
    ...sel(MESSAGES.stub, ["Literal[value='NOT_IMPLEMENTED']"]),
    ...sel(MESSAGES.serialized, [
      "CallExpression[callee.property.name=/^(toMatch|toContain)$/][callee.object.property.name='not'][callee.object.object.arguments.0.callee.object.name='JSON'][callee.object.object.arguments.0.callee.property.name='stringify']",
    ]),
  ],
};

function importBoundary({ mod, layer }) {
  if (mod) {
    return [
      { regex: `^@/mods/(?!${mod}/)[^/]+/(?!public$).+`, message: MESSAGES.mods },
      { regex: '^@/app/', message: MESSAGES.mods },
    ];
  }
  if (layer === 'app') {
    return [
      {
        regex: '^@/mods/([^/]+)/(?!(public|\\1\\.(nav|routes|panels|mocks))$).+',
        message: MESSAGES.app,
      },
    ];
  }
  if (layer === 'lib') return [{ regex: '^@/(mods|app)/', message: MESSAGES.layer }];
  return [];
}

/**
 * The rule set for one folder. Flags switch a family off where it belongs: `env` (reads env),
 * `http` (makes HTTP calls), `roles` (role logic), `dates` (the date helpers), `tooling`
 * (scripts and config, Node only); `test` adds the test bans and allows role names; `mod` /
 * `layer` pick the import boundary.
 */
export function rulesFor(flags) {
  const { env, http, roles, dates, test, tooling } = flags;
  const patterns = [...importBoundary(flags)];
  if (!http && !tooling) patterns.push({ group: HTTP_LIBS, message: MESSAGES.http });
  const groups = [
    selectors.import,
    env ? [] : selectors.env,
    roles || tooling ? [] : selectors.role,
    roles || test || tooling ? [] : selectors.roleLiteral,
    http || tooling ? [] : selectors.http,
    dates ? [] : selectors.dates,
    test ? selectors.test : [],
  ];
  const templateRoles = roles ? [] : [...selectors.role, ...(test ? [] : selectors.roleLiteral)];
  return {
    'no-restricted-globals':
      http || tooling ? 'off' : ['error', { name: 'fetch', message: MESSAGES.http }],
    'no-restricted-imports': [
      'error',
      {
        paths: http || tooling ? [] : NODE_HTTP.map((name) => ({ name, message: MESSAGES.http })),
        patterns,
      },
    ],
    'no-restricted-syntax': ['error', ...groups.flat()],
    'vue/no-restricted-syntax': templateRoles.length ? ['error', ...templateRoles] : 'off',
  };
}
