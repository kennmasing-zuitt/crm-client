import type { GraphqlError } from '../errors/graphqlError';

export type FieldErrors = Record<string, string>;

/**
 * `extensions.fields` -> { fieldName: message } for LInput's `error` prop.
 * The server path is the argument path ("input.name.family", "newPassword"); `prefix` is the
 * part the form does not use as a key. The first message per field wins.
 */
export function mapFieldErrors(error: GraphqlError | undefined, prefix = 'input.'): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error?.fields ?? []) {
    const key = issue.path.startsWith(prefix) ? issue.path.slice(prefix.length) : issue.path;
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/**
 * The form-level message: the server's sentence, unless every problem is already shown on a
 * field the form has (`known` = the form's field keys).
 */
export function formMessage(
  error: GraphqlError | undefined,
  known: readonly string[] = [],
  prefix = 'input.',
): string {
  if (!error) return '';
  const keys = Object.keys(mapFieldErrors(error, prefix));
  if (keys.length > 0 && keys.every((key) => known.includes(key))) return '';
  if (keys.length > 0) return error.fields.map((issue) => issue.message).join(' ');
  return withRetry(error);
}

function withRetry(error: GraphqlError): string {
  if (!error.retryAfterSeconds) return error.message;
  const minutes = Math.ceil(error.retryAfterSeconds / 60);
  const wait = minutes === 1 ? '1 minute' : `${minutes} minutes`;
  return `${error.message} Try again in ${wait}.`;
}
