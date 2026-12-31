# End-to-end suites

## Smoke (`npm run e2e:smoke`)

Vite alone on port 5310, no API and nothing mocked: the sign-in page must render in full. Saves
`test-results/smoke/**/sign-in.png`.

## Full (`npm run e2e`)

Playwright drives the real client against a real server and a freshly seeded database. Not part of
`npm run verify` and not run in CI (CI has no MongoDB replica set).

Needs Node 22, a MongoDB replica set, and the server repository next to this one (`../crm-server`,
or set `CRM_SERVER_DIR`) with its dependencies installed.

```sh
npm run e2e                                  # all specs
npm run e2e -- 02                            # one spec file
npx playwright show-report                   # the last run
```

Each run starts two servers and stops them at the end:

| What | Where | How |
|---|---|---|
| API | `http://localhost:4204` | `crm-server/scripts/e2e-server.sh`: drops database `crm_e2e`, seeds it, serves |
| Client | `http://localhost:5304` | `vite`, with `/graphql` proxied to the API |

## Environment

All optional; `playwright.config.ts` fills in what is missing.

| Variable | Default | Meaning |
|---|---|---|
| `CRM_SERVER_DIR` | `../crm-server` | Server repository |
| `SEED_DEMO_PASSWORD` | random for each run | Password of the seeded accounts |
| `E2E_STATE_DIR` | new folder in the temp dir | Kept sessions, used codes, sign-in budget of the run |
| `E2E_CHROMIUM` | Playwright's headless shell | Another Chromium binary |

## Specs

| File | Flow |
|---|---|
| `01-sign-in` | Each of the eight seeded roles signs in (password + computed code), lands on its home, sees its own nav |
| `02-forbidden-routes` | Each role lands on `/no-access` for routes it holds no permission for and other roles' home pages |

## How the suite lives with the server's rules

- **Sign-in rate limit** (10 sign-in step calls a minute for each address). `support/authBudget.ts`
  keeps the same count and waits for the next minute. `support/session.ts` keeps the session
  cookie of each seeded account for the run and reuses it in later specs.
- **Demo codes are computed.** `support/totp.ts` derives each demo secret the way the server seed
  does (HMAC-SHA1 of the demo password over `totp:<email>`, base32), so no secret is read from disk.
- **A code works once.** `support/totp.ts` remembers the 30-second step it used for each account
  and waits for the next step before it computes another code.
- One worker, files in order. Specs do not depend on each other's data, only on the seed.
