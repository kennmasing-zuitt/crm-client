import type { DealStage, LostReason, PipelineScope } from '@/generated/gql/graphql';

// Stage order, names and weights (DECISIONS 11; contract DealStage description).
export const OPEN_STAGES = ['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION'] as const;
export const STAGES: readonly DealStage[] = [...OPEN_STAGES, 'WON', 'LOST'];

export const STAGE_LABEL: Record<DealStage, string> = {
  LEAD: 'Lead',
  QUALIFIED: 'Qualified',
  PROPOSAL: 'Proposal',
  NEGOTIATION: 'Negotiation',
  WON: 'Won',
  LOST: 'Lost',
};

export const STAGE_WEIGHT: Record<DealStage, number> = {
  LEAD: 10,
  QUALIFIED: 25,
  PROPOSAL: 50,
  NEGOTIATION: 75,
  WON: 100,
  LOST: 0,
};

export const isClosedStage = (stage: DealStage) => stage === 'WON' || stage === 'LOST';
export const isOpenStage = (stage: string): stage is (typeof OPEN_STAGES)[number] =>
  (OPEN_STAGES as readonly string[]).includes(stage);
export const asStage = (value: unknown): DealStage | null =>
  STAGES.find((stage) => stage === value) ?? null;

/** "stage 2 of 6" position, 1-based. */
export const stageNumber = (stage: DealStage) => STAGES.indexOf(stage) + 1;

export const LOST_REASONS: readonly { value: LostReason; label: string }[] = [
  { value: 'PRICE', label: 'Price' },
  { value: 'COMPETITOR', label: 'Competitor' },
  { value: 'NO_BUDGET', label: 'No budget' },
  { value: 'NO_DECISION', label: 'No decision' },
  { value: 'TIMING', label: 'Timing' },
  { value: 'OTHER', label: 'Other' },
];
export const lostReasonLabel = (reason: LostReason | null | undefined) =>
  LOST_REASONS.find((r) => r.value === reason)?.label ?? '';

export const SCOPES: readonly { value: PipelineScope; label: string }[] = [
  { value: 'MINE', label: 'Mine' },
  { value: 'TEAM', label: 'Team' },
  { value: 'ALL', label: 'All' },
];
export const asScope = (value: unknown): PipelineScope | null =>
  SCOPES.find((s) => s.value === value)?.value ?? null;

/** Field limits from the contract descriptions. */
export const LIMITS = {
  title: 120,
  note: 200,
  contacts: 10,
  /** 10^13 centavos. */
  amount: 10_000_000_000_000,
} as const;

/** Board cards shown per column before "n more". */
export const COLUMN_PAGE = 12;
