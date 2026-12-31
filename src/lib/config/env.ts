// The only place that reads env (enforced by eslint).
// apiUrl '' = same origin: the session cookie is SameSite=Strict, so /graphql is proxied in dev.
export const env = {
  apiUrl: import.meta.env.VITE_API_URL ?? '',
} as const;
