// The only e2e file that reads the environment. playwright.config.ts sets both.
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
  /** Folder for what the specs share during one run (sessions, used codes, sign-in budget). */
  get stateDir() {
    return need('E2E_STATE_DIR');
  },
};
