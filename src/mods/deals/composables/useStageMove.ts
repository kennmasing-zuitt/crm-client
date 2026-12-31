import { computed, shallowRef } from 'vue';

import type { DealStage } from '@/generated/gql/graphql';

import type { Deal } from '../deals.api';
import type { LostInput } from './useBoard';

export type MoveRunner = (
  id: string,
  stage: DealStage,
  before: string | null,
  lost?: LostInput,
) => Promise<boolean>;

interface Asking {
  id: string;
  title: string;
  amount: number;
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
    deal: Pick<Deal, 'id' | 'title' | 'amount'>,
    stage: DealStage,
    before: string | null = null,
  ) {
    if (stage === 'WON' || stage === 'LOST') {
      asking.value = { id: deal.id, title: deal.title, amount: deal.amount, stage };
      return;
    }
    void run(deal.id, stage, before);
  }
  function confirm(lost?: LostInput) {
    const ask = asking.value;
    asking.value = null;
    if (ask) void run(ask.id, ask.stage, null, ask.stage === 'LOST' ? lost : undefined);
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
