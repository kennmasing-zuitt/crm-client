// Every call of the ai module lives here (eslint: no HTTP elsewhere). The visitor's key goes only
// to POST /ai/key (SYNTHESIS graft 1): never a GraphQL variable, never stored in the browser. The
// key is read from the argument into the request body and nothing keeps a reference to it.
import { graphql } from '@/generated/gql';
import type { AiProvider, RecordRefInput } from '@/generated/gql/graphql';
import { env, MOCK_MODE } from '@/lib/config/env';
import {
  BAD_RESPONSE,
  GraphqlError,
  NETWORK_ERROR,
  type GraphqlErrorItem,
} from '@/lib/errors/graphqlError';
import { emitSessionSignal, isSessionSignal } from '@/lib/errors/sessionSignals';
import { gql } from '@/lib/http/client';

export const AiStatusDoc = graphql(`
  query AiStatus {
    aiStatus {
      available
      provider
      model
    }
  }
`);
export const DraftReplyDoc = graphql(`
  mutation DraftReply($ref: RecordRefInput!, $instruction: String) {
    draftReply(ref: $ref, instruction: $instruction) {
      text
    }
  }
`);
export const SummarizeRecordDoc = graphql(`
  mutation SummarizeRecord($ref: RecordRefInput!) {
    summarizeRecord(ref: $ref) {
      text
    }
  }
`);

export type AiStatus = Awaited<ReturnType<typeof fetchAiStatus>>;

export const fetchAiStatus = () => gql(AiStatusDoc).then((d) => d.aiStatus);
export const draftReply = (ref: RecordRefInput, instruction?: string) =>
  gql(DraftReplyDoc, { ref, instruction: instruction || null }).then((d) => d.draftReply.text);
export const summarizeRecord = (ref: RecordRefInput) =>
  gql(SummarizeRecordDoc, { ref }).then((d) => d.summarizeRecord.text);

// Mock mode (development only) has no /ai/key route: it remembers the provider, never the key,
// and ai.mocks.ts answers aiStatus from it.
let mockProvider: AiProvider | null = null;
export const mockKeyProvider = () => mockProvider;

/**
 * POST a JSON body to an /ai/key route. The answer is {status} on success and, like /graphql,
 * {errors: [{message, extensions: {code, fields}}]} on a refusal.
 */
async function postKeyRoute(path: string, body: unknown): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}${path}`, {
      method: 'POST',
      // x-crm-client is the server's CSRF header; the session cookie is same-origin.
      headers: { 'content-type': 'application/json', 'x-crm-client': 'web' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
  } catch {
    throw GraphqlError.local(NETWORK_ERROR, 'Cannot reach the server.');
  }
  if (res.ok) return;
  let error = GraphqlError.local(
    BAD_RESPONSE,
    `The server returned an error (HTTP ${res.status}).`,
  );
  try {
    const parsed = (await res.json()) as { errors?: GraphqlErrorItem[] };
    if (Array.isArray(parsed.errors) && parsed.errors.length)
      error = new GraphqlError(parsed.errors);
  } catch {
    // Not JSON (a proxy's page): keep the HTTP status message.
  }
  if (isSessionSignal(error.code)) emitSessionSignal(error.code);
  throw error;
}

/** Hands the key to the server for this session. Resolves with nothing: status is re-read. */
export async function setAiKey(provider: AiProvider, key: string): Promise<void> {
  if (MOCK_MODE) {
    mockProvider = provider;
    return;
  }
  await postKeyRoute('/ai/key', { provider, key });
}

/** Forgets the key on the server. */
export async function clearAiKey(): Promise<void> {
  if (MOCK_MODE) {
    mockProvider = null;
    return;
  }
  await postKeyRoute('/ai/key/clear', {});
}
