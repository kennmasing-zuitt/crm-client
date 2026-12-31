<script setup lang="ts">
import { Plus } from 'lucide-vue-next';
import { ref } from 'vue';

import {
  LButton,
  LCheckbox,
  LChip,
  LInput,
  LSegmented,
  LSelect,
  LStatusDot,
  LTabs,
  LTextarea,
} from '../components/ui';

const name = ref('Maricel Dizon');
const email = ref('maricel@lakbay');
const stage = ref('PROPOSAL');
const notes = ref('');
const done = ref(true);
const view = ref('table');
const tab = ref('call');
const stages = [
  { value: 'LEAD', label: 'Lead' },
  { value: 'QUALIFIED', label: 'Qualified' },
  { value: 'PROPOSAL', label: 'Proposal' },
];
</script>

<template>
  <section class="kit-sec" aria-label="Controls">
    <h2 class="t-section">Controls</h2>
    <div class="kit-cols">
      <div class="l-stack">
        <h3 class="t-label">Buttons</h3>
        <div class="l-row">
          <LButton variant="primary" :icon="Plus">Add deal</LButton>
          <LButton>Export</LButton>
          <LButton variant="ghost">Filter</LButton>
          <LButton variant="danger">Archive</LButton>
        </div>
        <div class="l-row">
          <LButton variant="primary" size="lg">Save</LButton>
          <LButton size="sm">Log call</LButton>
          <LButton variant="primary" loading>Save</LButton>
          <LButton disabled>Merge</LButton>
        </div>
        <h3 class="t-label">Chips and dots</h3>
        <div class="l-row">
          <LChip tone="success">Won</LChip>
          <LChip tone="waiting">Due in 1h</LChip>
          <LChip tone="danger">Breached</LChip>
          <LChip tone="closed">Lost</LChip>
          <LChip>Proposal</LChip>
        </div>
        <div class="l-row">
          <LStatusDot tone="waiting" label="Stale 9 days" /><span>Stale 9d</span>
          <LStatusDot tone="danger" label="Overdue" /><span>Overdue 2d</span>
          <LStatusDot tone="success" label="SLA met" /><span>Met</span>
        </div>
      </div>
      <div class="l-stack">
        <h3 class="t-label">Fields</h3>
        <LInput v-model="name" label="Name" />
        <LInput v-model="email" label="Email" type="email" error="Enter an email address." />
        <LSelect v-model="stage" label="Stage" :options="stages" />
        <LTextarea v-model="notes" label="Notes" optional />
        <LCheckbox v-model="done" label="Done" />
      </div>
      <div class="l-stack">
        <h3 class="t-label">View switch</h3>
        <LSegmented
          v-model="view"
          label="View"
          :options="[
            { value: 'table', label: 'Table' },
            { value: 'board', label: 'Board' },
          ]"
        />
        <h3 class="t-label">Tabs</h3>
        <LTabs
          v-model="tab"
          label="Log"
          :tabs="[
            { key: 'call', label: 'Call' },
            { key: 'email', label: 'Email' },
            { key: 'meeting', label: 'Meeting' },
            { key: 'note', label: 'Note' },
            { key: 'task', label: 'Task', count: 2 },
          ]"
        />
      </div>
    </div>
  </section>
</template>
