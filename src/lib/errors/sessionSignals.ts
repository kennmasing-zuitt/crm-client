// The shared client reports a lost session here; the app shell subscribes (src/app/sessionSignals.ts).
// lib cannot import a module, so this is the one seam between gql() and the session.
export type SessionSignal = 'UNAUTHENTICATED';

type Handler = (signal: SessionSignal) => void;
const handlers = new Set<Handler>();

export function isSessionSignal(code: string): code is SessionSignal {
  return code === 'UNAUTHENTICATED';
}

export function onSessionSignal(handler: Handler): () => void {
  handlers.add(handler);
  return () => handlers.delete(handler);
}

export function emitSessionSignal(signal: SessionSignal): void {
  for (const handler of handlers) handler(signal);
}
