// Runtime config; mockMode.ts also reads DEV at its dynamic-import guard.
// apiUrl '' = same origin: the session cookie is SameSite=Strict, so /graphql is proxied in dev.
export const env = {
  apiUrl: import.meta.env.VITE_API_URL ?? '',
} as const;

/**
 * VITE_API=mock (development only) answers every call from the contract and the modules' mocks.
 * The import-site DEV guard removes production mock chunks (scripts/check-dist.mjs proves it).
 */
export const MOCK_MODE: boolean = import.meta.env.DEV && import.meta.env.VITE_API === 'mock';
