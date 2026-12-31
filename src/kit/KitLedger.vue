<script setup lang="ts">
import { computed, ref } from 'vue';

import {
  goToRows,
  groupRows,
  LButton,
  LDrawer,
  LDataRow,
  LPalette,
  PageHeading,
  TimelineTag,
  WeightBar,
} from '../components/ui';
import { tagFor } from '../components/crm/timeline';
import { kitHits } from './fixtures';
import {
  KIT_DEALS,
  KIT_DESTINATIONS,
  KIT_FACTS,
  KIT_KINDS,
  KIT_LARGEST,
  KIT_RECORD_FACTS,
  KIT_STAGE,
  peso,
} from './ledgerFixtures';

// Weighted Ledger marks (DECISIONS 17-18): heading facts, weight bars, timeline tags, the
// stepping drawer and the command palette with its "Go to" list.
const at = ref<number | null>(null);
// One of every tag label, to check each fits the 64 px tag.
const TAGS = [...new Set(KIT_KINDS.map(tagFor))];
const deal = computed(() => (at.value === null ? null : KIT_DEALS[at.value]));
const paletteOpen = ref(false);
const q = ref('');
const groups = computed(() => {
  const records = groupRows(
    kitHits(q.value),
    (hit) => hit.group,
    (hit) => ({ id: hit.id, label: hit.title, meta: hit.meta }),
  );
  return [...records, { label: 'Go to', rows: goToRows(KIT_DESTINATIONS, q.value) }].filter(
    (g) => g.rows.length,
  );
});
</script>

<template>
  <section class="kit-sec" aria-label="Ledger marks">
    <h2 class="t-section">Heading facts, weight bar, timeline tags, drawer, palette</h2>
    <PageHeading title="Pipeline" :facts="KIT_FACTS">
      <template #actions><LButton variant="primary">Add deal</LButton></template>
    </PageHeading>
    <PageHeading title="Maria Theresa Villanueva" :facts="KIT_RECORD_FACTS" record />
    <div class="kit-cols">
      <div>
        <h3 class="t-label">{{ KIT_STAGE.label }}, weight {{ KIT_STAGE.weightPct }}%</h3>
        <ul class="kit-deals">
          <li v-for="(d, i) in KIT_DEALS" :key="d.id">
            <button type="button" class="kit-deal" @click="at = i">
              <b>{{ d.name }}</b>
              <span class="t-meta">{{ d.company }}</span>
              <span class="kit-deal-line">
                <WeightBar
                  :value="d.value"
                  :max="KIT_LARGEST"
                  :weight-pct="KIT_STAGE.weightPct"
                  :format="peso"
                />
                <b class="l-fig">{{ peso(d.value) }}</b>
              </span>
            </button>
          </li>
        </ul>
      </div>
      <div>
        <h3 class="t-label">Weight 0, 25, 100 and an empty value</h3>
        <div class="l-stack l-stack-sm">
          <WeightBar :value="4372000" :max="KIT_LARGEST" :weight-pct="0" :format="peso" />
          <WeightBar :value="2000000" :max="KIT_LARGEST" :weight-pct="25" :format="peso" />
          <WeightBar :value="4372000" :max="KIT_LARGEST" :weight-pct="100" :format="peso" />
          <WeightBar :value="0" :max="KIT_LARGEST" :weight-pct="50" :format="peso" />
        </div>
        <h3 class="t-label">Timeline tags</h3>
        <div class="l-row kit-surface">
          <TimelineTag label="Call" variant="scheduled" />
          <TimelineTag label="Meeting" variant="scheduled" />
          <TimelineTag v-for="tag in TAGS" :key="tag" :label="tag" />
        </div>
      </div>
      <div>
        <h3 class="t-label">Palette</h3>
        <LButton @click="paletteOpen = true">Open palette</LButton>
      </div>
    </div>
    <LDrawer
      :open="deal !== null"
      :title="deal?.name ?? ''"
      :position="
        at === null ? null : { index: at, total: KIT_DEALS.length, label: KIT_STAGE.label }
      "
      @close="at = null"
      @prev="at = (at ?? 1) - 1"
      @next="at = (at ?? -1) + 1"
    >
      <dl v-if="deal" class="l-datarows">
        <LDataRow label="Company" :value="deal.company" />
        <LDataRow label="Stage" :value="KIT_STAGE.label" />
        <LDataRow label="Value" :value="peso(deal.value)" />
      </dl>
    </LDrawer>
    <LPalette
      v-model:query="q"
      :open="paletteOpen"
      :groups="groups"
      @close="paletteOpen = false"
      @pick="paletteOpen = false"
    />
  </section>
</template>
