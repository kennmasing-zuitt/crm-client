import type { OutboxRow } from '../mail.api';

// Where an outbox message came from: its label and the record page it links to.
export const SOURCE = { CAMPAIGN: 'Campaign', CSAT: 'CSAT request' } as const;

export const sourcePath = (row: OutboxRow): string =>
  row.source.kind === 'CAMPAIGN' ? `/campaigns/${row.source.id}` : `/tickets/${row.source.id}`;
