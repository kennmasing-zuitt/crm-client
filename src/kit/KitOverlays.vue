<script setup lang="ts">
import { ref } from 'vue';

import * as ui from '../components/ui';

const props = defineProps<{ open?: string | null }>();
const drawer = ref(props.open === 'drawer');
const modal = ref(props.open === 'modal');
const given = ref('Jose Antonio');
const family = ref('Reyes');
const email = ref('jreyes@crm.local');
const reason = ref('');
const toast = ui.useToast();
if (props.open === 'toast') toast.push({ tone: 'success', text: 'Account saved.' });
</script>

<template>
  <section class="kit-sec">
    <h2>Overlays</h2>
    <div class="l-row">
      <ui.LButton @click="drawer = true">Open drawer</ui.LButton>
      <ui.LButton @click="modal = true">Open modal</ui.LButton>
      <ui.LButton @click="toast.push({ tone: 'success', text: 'Account saved.' })">
        Success toast
      </ui.LButton>
      <ui.LButton @click="toast.push({ tone: 'error', text: 'That email is already in use.' })">
        Error toast
      </ui.LButton>
      <ui.LButton @click="toast.push({ tone: 'info', text: 'Signed out.' })">Info toast</ui.LButton>
    </div>
    <ui.LDrawer :open="drawer" title="Edit account" @close="drawer = false">
      <div class="l-grid-2">
        <ui.LInput v-model="given" label="Given name" required />
        <ui.LInput v-model="family" label="Family name" required />
      </div>
      <ui.LInput v-model="email" label="Email" type="email" required />
      <dl class="l-datarows">
        <ui.LDataRow label="Role" value="Sales Rep" />
        <ui.LDataRow label="Created" value="02 Nov 2026, 10:15" />
      </dl>
      <template #footer>
        <ui.LButton @click="drawer = false">Cancel</ui.LButton>
        <ui.LButton variant="primary">Save changes</ui.LButton>
      </template>
    </ui.LDrawer>
    <ui.LModal :open="modal" title="Disable account" @close="modal = false">
      <dl class="l-datarows">
        <ui.LDataRow label="Account" value="REYES, Jose Antonio" />
        <ui.LDataRow label="Role" value="Sales Rep" />
      </dl>
      <ui.LTextarea v-model="reason" label="Reason" :rows="2" required />
      <template #footer>
        <ui.LButton @click="modal = false">Keep account</ui.LButton>
        <ui.LButton variant="danger">Disable account</ui.LButton>
      </template>
    </ui.LModal>
  </section>
</template>
