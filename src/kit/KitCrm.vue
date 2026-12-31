<script setup lang="ts">
import { ref } from 'vue';

import { OwnerPicker, RecordPanels, RecordPicker, RecordTimelineList } from '../components/crm';
import type { RecordHit } from '../components/crm/keys';
import { LDataRow } from '../components/ui';
import { KIT_NOW, KIT_TIMELINE } from './fixtures';
import { KIT_UPCOMING } from './ledgerFixtures';

const record = { type: 'CONTACT' as const, id: 'c1' };
const linked = ref<RecordHit | null>(null);
const owner = ref('u2');
</script>

<template>
  <section class="kit-sec" aria-label="Record">
    <h2 class="t-section">Record panels, timeline, pickers</h2>
    <div class="l-record">
      <dl class="l-datarows">
        <LDataRow label="Owner" value="Carmela Villanueva" />
        <LDataRow label="Lifecycle" value="Customer" />
        <LDataRow label="Phone" value="+63 917 555 0142" />
        <LDataRow label="City" value="Quezon City" />
      </dl>
      <div class="l-stack">
        <RecordTimelineList :items="[...KIT_UPCOMING, ...KIT_TIMELINE]" :now="KIT_NOW" />
        <RecordTimelineList :items="[]" :now="KIT_NOW" />
      </div>
      <RecordPanels :record="record" />
    </div>
    <div class="kit-cols">
      <RecordPicker
        v-model="linked"
        label="Linked record"
        :types="['CONTACT', 'COMPANY', 'DEAL']"
      />
      <OwnerPicker v-model="owner" />
    </div>
  </section>
</template>
