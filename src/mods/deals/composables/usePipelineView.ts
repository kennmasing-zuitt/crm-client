import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import type { PipelineScope } from '@/generated/gql/graphql';
import { scopeOf } from '@/lib/authz/table';
import { useSession } from '@/mods/auth/public';

import { SCOPES } from '../lib/stages';
import { readView, viewQuery, type DealView } from '../lib/view';

// The Pipeline page's view (board/table, Mine/Team/All, filters, open deal) lives in the URL.
// Mine/Team/All follow the reader's deals:read scope: O (own) = Mine only, T (team) = Mine and Team,
// A (all) = every option. The default is the widest one the reader has.
const WIDTH = { O: 0, T: 1, A: 2 } as const;

export function usePipelineView() {
  const route = useRoute();
  const router = useRouter();
  const { me } = useSession();

  const width = computed(() => {
    const roleKey = me.value?.roleKey;
    const letter = roleKey ? scopeOf(roleKey, 'deals:read') : null;
    return letter ? WIDTH[letter] : (0 as number);
  });
  const scopeOptions = computed(() =>
    SCOPES.map((s, i) => ({ value: s.value, label: s.label, disabled: i > width.value })),
  );
  const fallback = computed<PipelineScope>(() => SCOPES[width.value]!.value);
  const view = computed<DealView>(() => {
    const read = readView(route.query, fallback.value);
    const allowed = SCOPES.findIndex((s) => s.value === read.scope) <= width.value;
    return allowed ? read : { ...read, scope: fallback.value };
  });
  const openId = computed(() => {
    const id = route.query.deal;
    return typeof id === 'string' && id ? id : null;
  });

  function setView(next: DealView, deal: string | null = openId.value) {
    void router.replace({ query: viewQuery(next, deal) });
  }
  function openDeal(id: string | null) {
    void router.replace({ query: viewQuery(view.value, id) });
  }

  return {
    view,
    openId,
    scope: computed(() => view.value.scope),
    scopeOptions,
    meId: () => me.value?.id ?? null,
    setView,
    openDeal,
  };
}
