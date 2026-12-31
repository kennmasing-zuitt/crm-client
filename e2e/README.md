# End-to-end suites

## Smoke (`npm run e2e:smoke`)

Vite alone on port 5310, no API and nothing mocked. The sign-in page must render in full.
Saves `test-results/smoke/**/sign-in.png`. A refused API connection is expected in this suite.

## Live auth (`npm run e2e`)

Playwright drives the real client and real server with a fresh `crm_e2e_<run>` database.
The CI e2e job provisions a MongoDB replica set; the suite is separate from `verify`.
Requires Node 22+, Chromium, MongoDB and an installed server checkout (`CRM_SERVER_DIR`).
No database is dropped or reset: the runner rejects a database that already has collections.

```sh
# Local CRM workspace: heavy runs must use the shared lock.
CRM_SERVER_DIR=../s0-shell-api-live E2E_MONGO=mongodb://127.0.0.1:27037 E2E_RS=crm \
  bash ../../tools/with-lock.sh npm run -s e2e
npx playwright show-report
```

Each run starts and stops a fresh API (`4204`) and Vite (`5304`), proxying `/graphql` to the API.
`scripts/e2e-server.mjs` validates the database prefix and replica set, seeds once, and starts
that checkout's server. Seed diagnostics and secrets are private files in `E2E_STATE_DIR`.
Never attach that directory, traces or storage-state files to public reports.

## Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `CRM_SERVER_DIR` | `../crm-server` | Installed server checkout |
| `E2E_DB` | unique `crm_e2e_<timestamp>` | Fresh database, lowercase letters/digits/underscores |
| `E2E_MONGO` | `mongodb://127.0.0.1:27017` | Base URI, no database path |
| `E2E_RS` | `rs0` | Required replica-set identity |
| `E2E_PORT` | `4204` | API port; may not already be serving |
| `E2E_CLIENT_PORT` | `5304` | Vite port |
| `E2E_STATE_DIR` | new private scratch directory | Sessions, used-code steps, budget, private seed output |
| `SEED_DEMO_PASSWORD` | random per run | Demo account password, never printed |
| `SEED_TOTP_ROOT` | random per run | Demo authenticator derivation root, never printed |
| `E2E_CHROMIUM` | Playwright Chromium | Optional executable path |
| `E2E_NOW` | today's Manila date at 10:00 Manila | Browser clock (set once per run; leave unset) |
| `E2E_FAKE_NOW` | unset | A future ISO instant to run the suite as if it were then |

## Assertions

- `01-sign-in`: all 12 demo accounts complete password plus authenticator sign-in, land on
  their role's home and see exactly their permitted navigation. One account per each of the
  eight roles walks every nav entry and saves screenshots at 1440 and 390 pixels.
- `02-forbidden-routes`: each role's forbidden nav routes (plus account creation where denied)
  land on `/no-access`; the signed-in session remains usable.
- `03-enrolment`: Super Admin creates a Viewer through the New account form; that person signs in
  with the one-time temporary password, sets a new one, sees the server's real `qrSvg` and setup
  key, confirms a code derived from that key and lands on My day. The palette (`/`) then lists the
  Viewer's nav under "Go to" and opens Pipeline. Screens: `enrol-1440/390.png`, `palette-1440.png`.
- `04-route-tour`: every route of every module, as the role that works there, at 1440 and 390.
- `05-audit`: Super Admin creates, disables, enables, unlocks, resets 2FA for and re-roles a new
  account: exactly one audit row per action. A Regular Admin's two refusals (PERMISSION, RANK)
  and those six rows head the Audit page with their labels; no Event cell shows a raw key.
- Browser clock is installed before navigation at the run's own Manila date, 10:00 Asia/Manila,
  then running (`e2e/support/clock.ts`; fixed once per run in `E2E_NOW`). Specs derive every date
  from it, so they pass on any day. Server time and TOTP remain real. `E2E_FAKE_NOW=<ISO instant>`
  (future only) runs the suite as if it were then: every Node process (runner, seed, server) is
  shifted by one offset (`scripts/e2e-clock-shift.mjs`) and the browser date follows. Retries are zero and GraphQL `errors[]` fails fixture teardown.
- The sign-in budget waits before deriving a code. Secrets match the real seed:
  `base32(HMAC-SHA256(SEED_TOTP_ROOT, email))[0..32]`. Used 30-second steps are tracked per account.
- One worker; saved session cookies are reused in subsequent tests to respect rate limits.

These are live browser/API/database assertions, not the mock-link unit suite. Module business
pages remain slice-0 heading stubs; navigating them is not evidence of implemented business flows.
