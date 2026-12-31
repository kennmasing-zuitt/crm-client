// The only e2e file that reads the environment. playwright.config.ts sets the first three.
function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Run the suite with: npm run e2e`);
  return value;
}

export const e2eEnv = {
  /** Password of every seeded demo account. Never printed. */
  get demoPassword() {
    return need('SEED_DEMO_PASSWORD');
  },
  /** Root the server seed derives each demo authenticator secret from. Never printed. */
  get totpRoot() {
    return need('SEED_TOTP_ROOT');
  },
  /** Folder for what the specs share during one run (sessions, used codes, sign-in budget). */
  get stateDir() {
    return need('E2E_STATE_DIR');
  },
  /** The browser clock of this run (playwright.config.ts, e2e/support/clock.ts). */
  get now() {
    return new Date(need('E2E_NOW'));
  },
  /** E2E_GRAPHQL_LOG=1 writes one line per GraphQL request to the state folder (request audit). */
  get graphqlLog() {
    return !!process.env.E2E_GRAPHQL_LOG;
  },
};
