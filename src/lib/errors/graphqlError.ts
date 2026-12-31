/** One entry of `extensions.fields` on a VALIDATION_ERROR. */
export interface FieldIssue {
  path: string;
  rule?: string;
  message: string;
}

export interface GraphqlErrorItem {
  message: string;
  path?: (string | number)[];
  extensions?: {
    code?: string;
    fields?: FieldIssue[] | null;
    retryAfterSeconds?: number | null;
    currentVersion?: number | null;
    requestId?: string;
  };
}

/** Codes raised by the client itself, never by the server. */
export const NETWORK_ERROR = 'NETWORK_ERROR';
export const BAD_RESPONSE = 'BAD_RESPONSE';

/** A failed GraphQL call. `code` is the first error's `extensions.code`. */
export class GraphqlError extends Error {
  readonly code: string;
  readonly fields: FieldIssue[];
  readonly retryAfterSeconds: number | null;
  readonly currentVersion: number | null;
  readonly requestId: string | null;

  constructor(public readonly errors: GraphqlErrorItem[]) {
    super(errors.map((e) => e.message).join('; '));
    this.name = 'GraphqlError';
    const first = errors[0]?.extensions ?? {};
    this.code = first.code ?? 'INTERNAL_ERROR';
    this.fields = errors.flatMap((e) => e.extensions?.fields ?? []);
    this.retryAfterSeconds = first.retryAfterSeconds ?? null;
    this.currentVersion = first.currentVersion ?? null;
    this.requestId = first.requestId ?? null;
  }

  static local(code: string, message: string): GraphqlError {
    return new GraphqlError([{ message, extensions: { code } }]);
  }
}

/** Anything thrown becomes a GraphqlError, so pages handle one shape. */
export function toGraphqlError(thrown: unknown): GraphqlError {
  if (thrown instanceof GraphqlError) return thrown;
  return GraphqlError.local('INTERNAL_ERROR', 'Something went wrong. Try again.');
}
