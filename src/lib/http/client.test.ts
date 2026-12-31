import { afterEach, describe, expect, it, vi } from 'vitest';

import { GraphqlError } from '../errors/graphqlError';
import { onSessionSignal } from '../errors/sessionSignals';

import { gql, type TypedDocument } from './client';

const HealthDoc = '{ health }' as unknown as TypedDocument<{ health: string }, undefined>;
const BookDoc =
  'mutation Book($input: X!) { book(input: $input) { id } }' as unknown as TypedDocument<
    { book: { id: string } },
    { input: { reason: string } }
  >;

function respond(body: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const failure = (code: string, extra: object = {}) => ({
  errors: [{ message: `${code} happened.`, extensions: { code, ...extra } }],
});
async function caught(run: Promise<unknown>): Promise<GraphqlError> {
  const error = await run.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(GraphqlError);
  return error as GraphqlError;
}

afterEach(() => vi.unstubAllGlobals());

describe('gql', () => {
  it('posts the document and variables same-origin with the CSRF header', async () => {
    const fetchMock = respond({ data: { book: { id: 'a1' } } });
    const data = await gql(BookDoc, { input: { reason: 'Follow-up' } });
    expect(data.book.id).toBe('a1');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/graphql');
    expect(init.credentials).toBe('include');
    expect(init.headers).toMatchObject({ 'x-crm-client': 'web' });
    expect(JSON.parse(String(init.body))).toEqual({
      query: BookDoc.toString(),
      variables: { input: { reason: 'Follow-up' } },
    });
  });

  it('maps extensions to code, fields and retryAfterSeconds', async () => {
    const fields = [{ path: 'input.reason', rule: 'too_long', message: 'At most 200 characters.' }];
    respond(failure('VALIDATION_ERROR', { fields, requestId: 'r-1' }));
    const error = await caught(gql(BookDoc, { input: { reason: 'x' } }));
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.fields).toEqual(fields);
    expect(error.requestId).toBe('r-1');
    expect(error.message).toBe('VALIDATION_ERROR happened.');

    respond(failure('ACCOUNT_LOCKED', { retryAfterSeconds: 900 }));
    expect((await caught(gql(HealthDoc))).retryAfterSeconds).toBe(900);

    respond(failure('VERSION_CONFLICT', { currentVersion: 7 }));
    expect((await caught(gql(HealthDoc))).currentVersion).toBe(7);
  });

  it('falls back to INTERNAL_ERROR when the server sends no code', async () => {
    respond({ errors: [{ message: 'no' }] });
    const error = await caught(gql(HealthDoc));
    expect(error.code).toBe('INTERNAL_ERROR');
    expect(error.fields).toEqual([]);
  });

  it('signals UNAUTHENTICATED once and still throws', async () => {
    const seen: string[] = [];
    const off = onSessionSignal((signal) => seen.push(signal));
    respond(failure('UNAUTHENTICATED'));
    expect((await caught(gql(HealthDoc))).code).toBe('UNAUTHENTICATED');
    off();
    expect(seen).toEqual(['UNAUTHENTICATED']);
  });

  it('signals SESSION_EXPIRED as a lost session too', async () => {
    const seen: string[] = [];
    const off = onSessionSignal((signal) => seen.push(signal));
    respond(failure('SESSION_EXPIRED'));
    expect((await caught(gql(HealthDoc))).code).toBe('SESSION_EXPIRED');
    off();
    expect(seen).toEqual(['SESSION_EXPIRED']);
  });

  it('does not signal for other codes (rate limit, server error, forbidden)', async () => {
    const handler = vi.fn();
    const off = onSessionSignal(handler);
    for (const code of ['FORBIDDEN', 'RATE_LIMITED', 'INTERNAL_ERROR']) {
      respond(failure(code));
      await caught(gql(HealthDoc));
    }
    off();
    expect(handler).not.toHaveBeenCalled();
  });

  it('reports an unreachable server as NETWORK_ERROR', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    const error = await caught(gql(HealthDoc));
    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.message).toBe('Cannot reach the server.');
  });

  it('reports a non-JSON reply as BAD_RESPONSE with the status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 502 })));
    const error = await caught(gql(HealthDoc));
    expect(error.code).toBe('BAD_RESPONSE');
    expect(error.message).toContain('502');
  });
});
