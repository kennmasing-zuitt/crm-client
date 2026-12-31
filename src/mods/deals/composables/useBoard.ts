import { ref, shallowRef, watch, type Ref } from 'vue';

import { useToast } from '@/components/ui';
import type { DealStage, LostReason, PipelineScope } from '@/generated/gql/graphql';
import { toGraphqlError, type GraphqlError } from '@/lib/errors/graphqlError';

import { fetchPipeline, moveDeal, type Deal } from '../deals.api';
import {
  buildBoard,
  insertDeal,
  isNoop,
  locate,
  moveLocal,
  replaceDeal,
  type BoardColumn,
} from '../lib/board';
import { STAGE_LABEL, isClosedStage } from '../lib/stages';

export interface LostInput {
  reason: LostReason;
  note: string | null;
}
const RELOAD_ON = new Set(['VERSION_CONFLICT', 'NOT_FOUND']);

/**
 * The board for a scope, one `pipeline` read: four open columns, then Won and Lost (closed in the
 * last 90 days). `move` is
 * optimistic: the card moves at once, the server's copy replaces it, and on an error the card goes
 * back where it was and a toast shows the server's message (a stale version reloads the board).
 */
export function useBoard(scope: Ref<PipelineScope>) {
  const columns = shallowRef<BoardColumn[]>([]);
  const loading = ref(false);
  const error = shallowRef<GraphqlError>();
  const pending = ref(new Set<string>());
  const { push } = useToast();
  let ticket = 0;

  async function load() {
    const mine = ++ticket;
    loading.value = true;
    try {
      const pipeline = await fetchPipeline(scope.value);
      if (mine !== ticket) return;
      columns.value = buildBoard(pipeline);
      error.value = undefined;
    } catch (thrown) {
      if (mine === ticket) error.value = toGraphqlError(thrown);
    } finally {
      if (mine === ticket) loading.value = false;
    }
  }
  watch(scope, () => void load(), { immediate: true });

  function setPending(id: string, on: boolean) {
    const next = new Set(pending.value);
    if (on) next.add(id);
    else next.delete(id);
    pending.value = next;
  }

  /** Moves a deal; resolves true when the server accepted it. */
  async function move(
    id: string,
    stage: DealStage,
    before: string | null,
    lost?: LostInput,
    closedOn?: string,
  ) {
    const at = locate(columns.value, id);
    if (!at || pending.value.has(id)) return false;
    if (isNoop(columns.value, id, stage, before)) return true;
    const from = columns.value[at.c]!;
    const backBefore = from.deals[at.d + 1]?.id ?? null;
    columns.value = moveLocal(columns.value, id, stage, before);
    setPending(id, true);
    try {
      const deal = await moveDeal({
        id,
        stage,
        beforeId: isClosedStage(stage) ? null : before,
        expectedVersion: at.deal.version,
        lostReason: lost?.reason ?? null,
        lostNote: lost?.note || null,
        closedOn: isClosedStage(stage) ? (closedOn ?? null) : null,
      });
      columns.value = replaceDeal(columns.value, deal);
      push({ tone: 'success', text: `${deal.title} moved to ${STAGE_LABEL[deal.stage]}` });
      return true;
    } catch (thrown) {
      const failure = toGraphqlError(thrown);
      const back = moveLocal(columns.value, id, from.stage, backBefore);
      columns.value = replaceDeal(back, at.deal);
      push({ tone: 'error', text: failure.message });
      if (RELOAD_ON.has(failure.code)) void load();
      return false;
    } finally {
      setPending(id, false);
    }
  }

  return {
    columns,
    loading,
    error,
    pending,
    load,
    move,
    /** A deal changed elsewhere (drawer, dialog): show the server's copy. */
    patch: (deal: Deal) => (columns.value = replaceDeal(columns.value, deal)),
    add: (deal: Deal) => (columns.value = insertDeal(columns.value, deal)),
  };
}
