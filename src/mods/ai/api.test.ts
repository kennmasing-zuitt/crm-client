import { afterEach, describe, expect, it, vi } from 'vitest';

import { makeExecutableSchema } from '@graphql-tools/schema';
import { graphql } from 'graphql';

import { CONTRACT_SDL } from '@/generated/sdl';

import { AiStatusDoc, clearAiKey, DraftReplyDoc, setAiKey } from './ai.api';
import { aiMocks } from './ai.mocks';

// A fake key shaped like a real one. It must only ever appear in the POST /ai/key body.
const CANARY = 'sk-canary-c-insights-0000000000000000';

function fakeFetch(status: number, body: unknown) {
  const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
    async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
afterEach(() => vi.unstubAllGlobals());

describe('POST /ai/key (SYNTHESIS graft 1: never GraphQL)', () => {
  it('sends the key in the JSON body of /ai/key only, with the CSRF header and the cookie', async () => {
    const fetchMock = fakeFetch(200, {
      status: { available: true, provider: 'OPENAI', model: 'gpt-4o-mini' },
    });
    await setAiKey('OPENAI', CANARY);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/ai/key');
    expect(url.includes(CANARY)).toBe(false);
    expect(init?.method).toBe('POST');
    expect(init?.credentials).toBe('include');
    expect(init?.headers).toEqual({ 'content-type': 'application/json', 'x-crm-client': 'web' });
    expect(JSON.parse(String(init?.body))).toEqual({ provider: 'OPENAI', key: CANARY });
  });

  it('clears over /ai/key/clear with an empty body', async () => {
    const fetchMock = fakeFetch(200, { status: { available: false, provider: null, model: null } });
    await clearAiKey();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect([url, init?.body]).toEqual(['/ai/key/clear', '{}']);
  });

  it("turns the server's refusal into an error with its code, message and fields", async () => {
    fakeFetch(400, {
      errors: [
        {
          message: 'Some fields need attention.',
          extensions: {
            code: 'VALIDATION_ERROR',
            fields: [{ path: 'key', rule: 'invalid', message: 'Not a valid key.' }],
          },
        },
      ],
    });
    const error = await setAiKey('ANTHROPIC', 'short').catch((e: unknown) => e);
    expect(error).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect((error as { fields: unknown[] }).fields).toEqual([
      { path: 'key', rule: 'invalid', message: 'Not a valid key.' },
    ]);
    expect((error as Error).message.includes('short')).toBe(false);
  });

  it('a non-JSON answer (a proxy page) still gives a plain error', async () => {
    fakeFetch(404, '<html>Not found</html>');
    await expect(setAiKey('GEMINI', CANARY)).rejects.toMatchObject({
      code: 'BAD_RESPONSE',
      message: 'The server returned an error (HTTP 404).',
    });
  });

  it('an unreachable server is NETWORK_ERROR', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );
    await expect(clearAiKey()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('a lost session is signalled to the shell like a GraphQL UNAUTHENTICATED', async () => {
    const { onSessionSignal } = await import('@/lib/errors/sessionSignals');
    const seen: string[] = [];
    const stop = onSessionSignal((signal) => seen.push(signal));
    fakeFetch(401, {
      errors: [{ message: 'Sign in to continue.', extensions: { code: 'UNAUTHENTICATED' } }],
    });
    await expect(setAiKey('OPENROUTER', CANARY)).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
    stop();
    expect(seen).toEqual(['UNAUTHENTICATED']);
  });
});

describe('GraphQL documents (contract ai.graphql)', () => {
  it('no document has a key variable', () => {
    for (const doc of [AiStatusDoc, DraftReplyDoc]) {
      expect(doc.toString()).not.toMatch(/\$key\b|apiKey/i);
    }
  });

  it('mock mode answers aiStatus and refuses drafts without a key (AI_UNAVAILABLE)', async () => {
    // The contract SDL with the ai module's mock answers, as mock mode runs them.
    const schema = makeExecutableSchema({
      typeDefs: CONTRACT_SDL,
      resolvers: {
        Query: { aiStatus: () => aiMocks.Query!.aiStatus!({}) },
        Mutation: { draftReply: () => aiMocks.Mutation!.draftReply!({}) },
      },
    });
    const run = (doc: { toString(): string }, variableValues = {}) =>
      graphql({ schema, source: doc.toString(), variableValues });
    const status = await run(AiStatusDoc);
    expect(status.errors).toBeUndefined();
    expect((status.data?.aiStatus as { available: boolean }).available).toBe(false);
    const draft = await run(DraftReplyDoc, { ref: { type: 'TICKET', id: 't1' } });
    expect(draft.errors?.[0]?.extensions.code).toBe('AI_UNAVAILABLE');
  });
});
