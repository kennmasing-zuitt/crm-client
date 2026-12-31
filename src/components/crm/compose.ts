import { useRoute, useRouter } from 'vue-router';

/**
 * The record-header -> Log composer hand-off (DECISIONS 20). A header button (contact, company,
 * deal) or a list row sets `?compose=<kind>`; the activities module's Log panel reads it, opens
 * that tab, focuses its first field and removes the query again, so the same button works every
 * time it is pressed and a deep link (`/contacts/<id>?compose=call`) opens the composer once.
 */
export type ComposeKind = 'call' | 'email' | 'meeting' | 'note' | 'task';
export const COMPOSE_KINDS: readonly ComposeKind[] = ['call', 'email', 'meeting', 'note', 'task'];

export const isComposeKind = (value: unknown): value is ComposeKind =>
  typeof value === 'string' && (COMPOSE_KINDS as readonly string[]).includes(value);

/** `compose(kind)` from a record header: the Log panel on that record opens on `kind`. */
export function useCompose() {
  const route = useRoute();
  const router = useRouter();
  return {
    compose: (kind: ComposeKind) => router.replace({ query: { ...route.query, compose: kind } }),
  };
}
