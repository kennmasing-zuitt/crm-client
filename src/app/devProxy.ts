import type { ProxyOptions } from 'vite';

/** The part of a dev-server request the bypass reads (node's IncomingMessage). */
export interface ProxiedRequest {
  method?: string;
  headers: { accept?: string };
}

/** Serves the client page for a browser opening a survey link; JSON calls go to the API. */
export function csatBypass(req: ProxiedRequest): string | undefined {
  const wantsJson = (req.headers.accept ?? '').includes('application/json');
  return req.method === 'GET' && !wantsJson ? '/index.html' : undefined;
}

/**
 * Dev-server proxy (vite.config.ts): every API route the server mounts, same origin so the
 * session cookie (SameSite=Strict) and the CSRF header travel with the request.
 * /graphql; POST /ai/key and /ai/key/clear (the AI key never goes through GraphQL); the public
 * CSAT REST route /csat/:token, whose GET is also the survey page the client renders.
 */
export function devProxy(target: string): Record<string, ProxyOptions> {
  return {
    '/graphql': { target, changeOrigin: false },
    '/ai/key': { target, changeOrigin: false },
    '/csat/': { target, changeOrigin: false, bypass: csatBypass },
  };
}
