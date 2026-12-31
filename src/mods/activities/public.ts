// The only file of the activities module other modules may import (eslint no-restricted-imports).
// Record pages: the Log composer arrives through the panels registry (area 'main'); a header
// button opens a tab with `useCompose()` (?compose=<kind>, src/components/crm), and
// onActivityLogged is the one reload signal: refetch the record and reload its timeline.
export { onActivityLogged, type LoggedEvent } from './lib/signals';
export type { ComposerKind } from './lib/compose';
export type { ActivityRow } from './activities.api';
