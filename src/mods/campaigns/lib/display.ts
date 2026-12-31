import type { CampaignStatus } from '@/generated/gql/graphql';

// Draft = editable (neutral); Queued = written to the outbox, final (settled, green).
export const STATUS_LABEL: Record<CampaignStatus, string> = { DRAFT: 'Draft', QUEUED: 'Queued' };
export const statusTone = (s: CampaignStatus) => (s === 'QUEUED' ? 'success' : 'neutral');
/** Recipients are snapshotted at send (contacts with an email, at most 5,000). */
export const RECIPIENT_CAP = 5000;
export const LIMITS = { name: 80, subject: 160, bodyText: 10000 };
