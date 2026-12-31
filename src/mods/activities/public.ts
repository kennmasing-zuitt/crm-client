// The only file of the activities module other modules may import (eslint no-restricted-imports).
// Record pages: the Log composer arrives through the panels registry (area 'main'); the header's
// "Log call" calls requestLog(record), and onActivityLogged reloads the page's timeline.
export { requestLog, onActivityLogged, type LoggedEvent } from './lib/signals';
export type { ComposerKind } from './lib/compose';
export type { ActivityRow } from './activities.api';
