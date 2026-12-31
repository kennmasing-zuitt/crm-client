// Turns contract/permissions.json (pulled byte for byte from crm-server, written there from
// src/mods/roles/table.ts) into src/generated/authz.ts: typed role and permission keys, the
// role homes and the role x key scope table. Fails loudly on any shape it does not expect, so a
// server change cannot slip through as an untyped value.
import { readFileSync } from 'node:fs';

const LETTERS = new Set(['A', 'T', 'O']);
const KINDS = new Set(['ADMIN', 'USER']);

function fail(message) {
  throw new Error(`gen-authz: contract/permissions.json ${message}`);
}
const isText = (v) => typeof v === 'string' && v.length > 0;

/** Validates the parsed JSON and returns { roles, permissions }. Exported for its test. */
export function readContract(json) {
  if (!json || !Array.isArray(json.roles) || !Array.isArray(json.permissions)) {
    fail('must have "roles" and "permissions" arrays.');
  }
  const roleKeys = new Set();
  for (const role of json.roles) {
    if (!isText(role.key) || !/^[A-Z_]+$/.test(role.key)) fail(`has a bad role key ${role.key}.`);
    if (roleKeys.has(role.key)) fail(`repeats role ${role.key}.`);
    if (!isText(role.label) || !KINDS.has(role.kind)) fail(`role ${role.key}: label or kind.`);
    if (!isText(role.home) || !role.home.startsWith('/')) fail(`role ${role.key}: home.`);
    if (!Number.isInteger(role.rank) || typeof role.hasTeam !== 'boolean') {
      fail(`role ${role.key}: rank or hasTeam.`);
    }
    roleKeys.add(role.key);
  }
  const permKeys = new Set();
  for (const perm of json.permissions) {
    if (!isText(perm.key) || !/^[a-z]+:[a-z-]+$/.test(perm.key)) fail(`bad key ${perm.key}.`);
    if (permKeys.has(perm.key)) fail(`repeats key ${perm.key}.`);
    if (!isText(perm.label) || !perm.scopes || typeof perm.scopes !== 'object') {
      fail(`key ${perm.key}: label or scopes.`);
    }
    for (const [role, letter] of Object.entries(perm.scopes)) {
      if (!roleKeys.has(role)) fail(`key ${perm.key}: unknown role ${role}.`);
      if (!LETTERS.has(letter)) fail(`key ${perm.key}: scope ${letter} is not A, T or O.`);
    }
    permKeys.add(perm.key);
  }
  return { roles: json.roles, permissions: json.permissions };
}

const q = (value) => JSON.stringify(value);

/** The TypeScript source of src/generated/authz.ts. */
export function authzSource({ roles, permissions }) {
  const lines = [
    '// Generated from contract/permissions.json by scripts/gen.mjs. Do not edit.',
    `export const ROLE_KEYS = [${roles.map((r) => q(r.key)).join(', ')}] as const;`,
    'export type RoleKey = (typeof ROLE_KEYS)[number];',
    `export const PERMISSION_KEYS = [${permissions.map((p) => q(p.key)).join(', ')}] as const;`,
    'export type PermissionKey = (typeof PERMISSION_KEYS)[number];',
    "export type ScopeLetter = 'A' | 'T' | 'O';",
    "export interface RoleDef { label: string; kind: 'ADMIN' | 'USER'; rank: number; home: string; hasTeam: boolean }",
    'export const ROLES: Record<RoleKey, RoleDef> = {',
    ...roles.map(
      (r) =>
        `  ${r.key}: { label: ${q(r.label)}, kind: ${q(r.kind)}, rank: ${r.rank}, home: ${q(r.home)}, hasTeam: ${r.hasTeam} },`,
    ),
    '};',
    'export const PERMISSION_LABELS: Record<PermissionKey, string> = {',
    ...permissions.map((p) => `  ${q(p.key)}: ${q(p.label)},`),
    '};',
    '/** Every role with the keys it holds and their scope; a key a role lacks is absent. */',
    'export const TABLE: Record<RoleKey, Partial<Record<PermissionKey, ScopeLetter>>> = {',
    ...roles.map((r) => {
      const held = permissions.filter((p) => p.scopes[r.key]);
      return `  ${r.key}: { ${held.map((p) => `${q(p.key)}: ${q(p.scopes[r.key])}`).join(', ')} },`;
    }),
    '};',
    '',
  ];
  return lines.join('\n');
}

export function generateAuthz(path) {
  let json;
  try {
    json = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    fail(`cannot be read (${error.message}). Run CRM_SERVER_DIR=<server> npm run contract:pull.`);
  }
  return authzSource(readContract(json));
}
