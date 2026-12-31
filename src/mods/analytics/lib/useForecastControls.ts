// The forecast page's controls, kept in the route query (?period=&on=&scope=) so a view can be
// linked and reloaded. Scope choices follow the reader's forecast:read scope (A: Mine, Team, All;
// T: Mine, Team; O: Mine): the server refuses anything wider (FORBIDDEN), so it is never offered.
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import type { ForecastPeriod, PipelineScope } from '@/generated/gql/graphql';
import { scopeOf, type ScopeLetter } from '@/lib/authz/table';
import { manilaDateKey } from '@/lib/format/dates';
import { useSession } from '@/mods/auth/public';

import { periodOptions, periodStart, shiftPeriod } from './periods';

const SCOPES: Record<ScopeLetter, PipelineScope[]> = {
  A: ['MINE', 'TEAM', 'ALL'],
  T: ['MINE', 'TEAM'],
  O: ['MINE'],
};
const SCOPE_LABELS: Record<PipelineScope, string> = { MINE: 'Mine', TEAM: 'Team', ALL: 'All' };

export function scopeChoices(letter: ScopeLetter | null): PipelineScope[] {
  return letter ? SCOPES[letter] : ['MINE'];
}

const one = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

export function useForecastControls() {
  const route = useRoute();
  const router = useRouter();
  const { me } = useSession();
  const today = manilaDateKey();

  const allowed = computed(() =>
    scopeChoices(me.value ? scopeOf(me.value.roleKey, 'forecast:read') : null),
  );
  const scopeOptions = computed(() =>
    allowed.value.map((value) => ({ value, label: SCOPE_LABELS[value] })),
  );

  const period = computed<ForecastPeriod>(() =>
    one(route.query.period) === 'MONTH' ? 'MONTH' : 'QUARTER',
  );
  const on = computed(() => {
    const asked = one(route.query.on);
    return periodStart(period.value, asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : today);
  });
  const scope = computed<PipelineScope>(() => {
    const asked = allowed.value.find((s) => s === one(route.query.scope));
    return asked ?? allowed.value[allowed.value.length - 1] ?? 'MINE';
  });
  const options = computed(() => {
    const list = periodOptions(period.value, today);
    return list.some((o) => o.value === on.value)
      ? list
      : [...list, ...periodOptions(period.value, on.value).filter((o) => o.value === on.value)];
  });

  function set(patch: Record<string, string>) {
    void router.replace({ query: { ...route.query, ...patch } });
  }

  return {
    period: computed({
      get: () => period.value,
      set: (next: string) =>
        set({ period: next, on: periodStart(next as ForecastPeriod, on.value) }),
    }),
    on: computed({ get: () => on.value, set: (next: string) => set({ on: next }) }),
    scope: computed({ get: () => scope.value, set: (next: string) => set({ scope: next }) }),
    options,
    scopeOptions,
    args: computed(() => ({
      period: period.value,
      scope: scope.value,
      on: on.value,
      previousOn: shiftPeriod(period.value, on.value, -1),
    })),
  };
}
