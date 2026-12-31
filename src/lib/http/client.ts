import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';

import { env } from '../config/env';
import {
  BAD_RESPONSE,
  GraphqlError,
  NETWORK_ERROR,
  type GraphqlErrorItem,
} from '../errors/graphqlError';
import { emitSessionSignal, isSessionSignal } from '../errors/sessionSignals';

/** A codegen document (`graphql(...)` from src/generated/gql): a string that carries its types. */
export type TypedDocument<TData, TVars> = DocumentTypeDecoration<TData, TVars> & {
  toString(): string;
};

export interface Body<TData> {
  data?: TData | null;
  errors?: GraphqlErrorItem[];
}

export type Transport = <TData>(query: string, variables: unknown) => Promise<Body<TData>>;
let transport: Transport | null = null;

/** Mock mode only (main.ts, VITE_API=mock in development): answer without a server. */
export function setTransport(next: Transport): void {
  transport = next;
}

async function post<TData>(query: string, variables: unknown): Promise<Body<TData>> {
  if (transport) return transport<TData>(query, variables);
  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}/graphql`, {
      method: 'POST',
      // x-crm-client is the server's CSRF header; the cookie is same-origin.
      headers: { 'content-type': 'application/json', 'x-crm-client': 'web' },
      credentials: 'include',
      body: JSON.stringify({ query, variables }),
    });
  } catch {
    throw GraphqlError.local(NETWORK_ERROR, 'Cannot reach the server.');
  }
  try {
    return (await res.json()) as Body<TData>;
  } catch {
    throw GraphqlError.local(BAD_RESPONSE, `The server returned an error (HTTP ${res.status}).`);
  }
}

/**
 * The shared GraphQL client. Modules call it from src/mods/<area>/<area>.api.ts only.
 * A lost session (UNAUTHENTICATED) is signalled once here; the error is still thrown so the
 * caller stops.
 */
export async function gql<TData, TVars>(
  doc: TypedDocument<TData, TVars>,
  variables?: TVars,
): Promise<TData> {
  const body = await post<TData>(doc.toString(), variables);
  if (body.errors?.length) {
    const error = new GraphqlError(body.errors);
    if (isSessionSignal(error.code)) emitSessionSignal(error.code);
    throw error;
  }
  if (body.data === undefined || body.data === null) {
    throw GraphqlError.local(BAD_RESPONSE, 'The server returned no data.');
  }
  return body.data;
}
