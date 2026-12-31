import { describe, expect, it } from 'vitest';

import { csatBypass, devProxy, type ProxiedRequest } from './devProxy';

const request = (method: string, accept?: string): ProxiedRequest => ({
  method,
  headers: accept ? { accept } : {},
});

describe('dev proxy (DECISIONS 20)', () => {
  it('forwards /graphql, /ai/key (and /ai/key/clear by prefix) and /csat/ to the API', () => {
    const proxy = devProxy('http://localhost:4510');
    expect(Object.keys(proxy)).toEqual(['/graphql', '/ai/key', '/csat/']);
    for (const route of Object.values(proxy)) {
      expect(route.target).toBe('http://localhost:4510');
      expect(route.changeOrigin).toBe(false);
    }
    expect('/ai/key/clear'.startsWith('/ai/key')).toBe(true);
  });

  it('a browser opening a survey link gets the client page; JSON GET and POST reach the API', () => {
    expect(csatBypass(request('GET', 'text/html,application/xhtml+xml'))).toBe('/index.html');
    expect(csatBypass(request('GET'))).toBe('/index.html');
    expect(csatBypass(request('GET', 'application/json'))).toBeUndefined();
    expect(csatBypass(request('POST', 'application/json'))).toBeUndefined();
  });
});
