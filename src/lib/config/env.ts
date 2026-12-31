// The only place that reads env (enforced by eslint).
// apiUrl '' = same origin: the session cookie is SameSite=Strict, so /graphql is proxied in dev.
// api 'mock' (dev only) answers every call from the contract and the modules' mocks.
export const env = {
  apiUrl: import.meta.env.VITE_API_URL ?? '',
  mock: import.meta.env.DEV && import.meta.env.VITE_API === 'mock',
} as const;
