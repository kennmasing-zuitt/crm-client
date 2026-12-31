import { computed, shallowRef } from 'vue';

import type { DealStage } from '@/generated/gql/graphql';

import type { Deal } from '../deals.api';
import type { LostInput } from './useBoard';

export type MoveRunner = (
  id: string,
  stage: DealStage,
  before: string | null,
  lost?: LostInput,
  closedOn?: string,
) => Promise<boolean>;

interface Asking {
  id: string;
  title: string;
  amount: number;
  createdAt: string;
  stage: 'WON' | 'LOST';
}

/**
 * Every way of moving a deal (drop, "Move to…", Mark won / Mark lost) goes through `request`:
 * open stages move at once; Lost first asks for the reason and Won confirms the close date.
 * Cancelling either dialog leaves the deal where it was.
 */
export function useStageMove(run: MoveRunner) {
  const asking = shallowRef<Asking | null>(null);

  function request(
    deal: Pick<Deal, 'id' | 'title' | 'amount' | 'createdAt'>,
    stage: DealStage,
    before: string | null = null,
  ) {
    if (stage === 'WON' || stage === 'LOST') {
      const { id, title, amount, createdAt } = deal;
      asking.value = { id, title, amount, createdAt, stage };
      return;
    }
    void run(deal.id, stage, before);
  }
  /** Lost passes the reason; Won the close date the person confirmed (today or earlier). */
  function confirm(lost?: LostInput, closedOn?: string) {
    const ask = asking.value;
    asking.value = null;
    if (ask) void run(ask.id, ask.stage, null, ask.stage === 'LOST' ? lost : undefined, closedOn);
  }

  return {
    asking,
    lostOpen: computed(() => asking.value?.stage === 'LOST'),
    wonOpen: computed(() => asking.value?.stage === 'WON'),
    request,
    confirm,
    cancel: () => (asking.value = null),
  };
}
