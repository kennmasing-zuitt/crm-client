import type { RecordType } from '@/generated/schema';

// Where each record type opens. ACTIVITY has no page of its own: a search never returns one.
const PATHS: Record<RecordType, string | null> = {
  CONTACT: '/contacts',
  COMPANY: '/companies',
  DEAL: '/deals',
  TICKET: '/tickets',
  CAMPAIGN: '/campaigns',
  SEGMENT: '/segments',
  ACTIVITY: null,
};

export const TYPE_LABELS: Record<RecordType, string> = {
  CONTACT: 'Contacts',
  COMPANY: 'Companies',
  DEAL: 'Deals',
  TICKET: 'Tickets',
  CAMPAIGN: 'Campaigns',
  SEGMENT: 'Segments',
  ACTIVITY: 'Activities',
};

/** The record page of a hit, or null when the type has no page. */
export function recordPath(ref: { type: RecordType; id: string }): string | null {
  const base = PATHS[ref.type];
  return base ? `${base}/${encodeURIComponent(ref.id)}` : null;
}
