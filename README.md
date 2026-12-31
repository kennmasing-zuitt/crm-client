# crm-client

CRM web client: Vue 3, Vite, TypeScript. Talks to [crm-server](https://github.com/kennmasing-zuitt/crm-server)
over GraphQL (`/graphql`, same origin). Scaffolded from Linea EHR's client; product decisions live in
the project decision log (`docs/decisions.md`).

## Setup

Node 22 (`.nvmrc`). The server's SDL is vendored in `contract/`; types are generated from it.

```bash
nvm use && npm ci
npm run dev            # vite on :5173, /graphql proxied to http://localhost:4000 (CRM_API_PROXY)
```

## Scripts

| Script | What it does |
|---|---|
| `verify` | line caps, ownership, Prettier check, typecheck, lint, boundaries, unit tests, build (what CI runs) |
| `test` | vitest unit tests |
| `build` | production build into `dist/` |
| `gen` | GraphQL types from `contract/*.graphql` + `src/mods/**/*.api.ts` (runs before most scripts) |
| `contract:pull` / `contract:check` | copy / compare the server SDL (`CRM_SERVER_DIR`, default `../crm-server`) |
| `e2e:smoke` | Playwright: the sign-in page renders, vite only |
| `e2e` | Playwright against a real, freshly seeded server (see `e2e/README.md`) |

## Layout

- `src/app`: router, guard, layouts, nav, titles.
- `src/mods/<area>`: one folder per feature (`auth`, `users`, `audit`, `roles`); each owns its
  `<area>.api.ts`, `<area>.routes.ts`, `<area>.nav.ts`.
- `src/components`, `src/lib`, `src/styles`: shared UI, helpers and CSS; they never import a module.
- `kit.html`: the UI kit (`npx vite`, then `/kit.html`).
