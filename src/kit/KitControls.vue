<script setup lang="ts">
import { KeyRound, Plus, Search, Trash2, UserPlus } from 'lucide-vue-next';
import { ref } from 'vue';

import * as ui from '../components/ui';

const email = ref('sales-rep@crm.local');
const password = ref('');
const phone = ref('0917 555 0142');
const amount = ref('125000');
const role = ref('SALES_REP');
const reason = ref('Left the company on 30 Dec 2026.');
const code = ref('4190');
const badCode = ref('418203');
const active = ref(true);
const view = ref('week');
const ROLES = [
  { value: 'SALES_REP', label: 'Sales Rep' },
  { value: 'SALES_MANAGER', label: 'Sales Manager' },
  { value: 'VIEWER', label: 'Viewer' },
];
</script>

<template>
  <section class="kit-sec">
    <h2>Controls</h2>
    <h3 class="l-micro">Buttons</h3>
    <div class="l-stack l-stack-sm">
      <div class="l-row">
        <ui.LButton variant="primary" :icon="Plus">New account</ui.LButton>
        <ui.LButton>Save changes</ui.LButton>
        <ui.LButton variant="danger" :icon="Trash2">Disable account</ui.LButton>
        <ui.LButton variant="ghost">Change</ui.LButton>
        <ui.LButton :icon="KeyRound" aria-label="Issue temporary password" />
      </div>
      <div class="l-row">
        <ui.LButton variant="primary" size="sm" :icon="UserPlus">Add</ui.LButton>
        <ui.LButton size="sm">Today</ui.LButton>
        <ui.LButton variant="primary" loading>Create account</ui.LButton>
        <ui.LButton loading>Save changes</ui.LButton>
        <ui.LButton variant="primary" disabled>Confirm enrolment</ui.LButton>
        <ui.LButton variant="ghost" disabled>Change</ui.LButton>
      </div>
    </div>
    <h3 class="l-micro">Fields</h3>
    <div class="kit-cols">
      <div class="l-stack">
        <ui.LInput v-model="email" label="Email" type="email" autocomplete="username" required />
        <ui.LInput v-model="password" label="Password" type="password" autocomplete="off" />
        <ui.LInput model-value="" label="Name or email" :icon="Search" />
      </div>
      <div class="l-stack">
        <ui.LInput
          v-model="phone"
          label="Mobile number"
          inputmode="tel"
          error="Enter an 11-digit mobile number starting with 09"
        />
        <div class="l-grid-2">
          <ui.LInput v-model="amount" label="Amount" suffix="PHP" inputmode="decimal" />
          <ui.LInput model-value="AC-000412" label="Reference" mono readonly />
        </div>
        <ui.LSelect v-model="role" label="Role" :options="ROLES" />
      </div>
      <div class="l-stack">
        <ui.LTextarea v-model="reason" label="Reason" :rows="3" :maxlength="200" />
        <ui.LSelect model-value="" label="Owner" :options="[]" error="Select an owner" />
        <ui.LCheckbox v-model="active" label="Active" />
        <ui.LCheckbox :model-value="false" label="Locked" disabled />
      </div>
    </div>
    <h3 class="l-micro">Authenticator code</h3>
    <div class="kit-cols">
      <ui.LCodeInput v-model="code" label="6-digit code" />
      <ui.LCodeInput v-model="badCode" label="6-digit code" error="Code is incorrect or expired" />
      <div class="l-stack">
        <ui.LSegmented
          v-model="view"
          label="View"
          :options="[
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month', disabled: true },
          ]"
        />
        <div class="l-row"><ui.LSpinner /><ui.LSpinner size="lg" label="Loading accounts" /></div>
      </div>
    </div>
  </section>
</template>
