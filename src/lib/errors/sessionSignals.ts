// The shared client reports a lost session here; the app shell subscribes (src/app/sessionSignals.ts).
// lib cannot import a module, so this is the one seam between gql() and the session.
// UNAUTHENTICATED: no session. SESSION_EXPIRED: the session timed out (not in the contract today;
// treated the same so a server that adds it still lands the person on sign-in). No other code does.
export type SessionSignal = 'UNAUTHENTICATED' | 'SESSION_EXPIRED';

type Handler = (signal: SessionSignal) => void;
const handlers = new Set<Handler>();

export function isSessionSignal(code: string): code is SessionSignal {
  return code === 'UNAUTHENTICATED' || code === 'SESSION_EXPIRED';
}

export function onSessionSignal(handler: Handler): () => void {
  handlers.add(handler);
  return () => handlers.delete(handler);
}

export function emitSessionSignal(signal: SessionSignal): void {
  for (const handler of handlers) handler(signal);
}
