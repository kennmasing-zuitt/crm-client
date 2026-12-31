<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { OwnerPicker, RecordPicker } from '@/components/crm';
import { LButton, LDialog, LInput, LSelect } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage } from '@/lib/forms/fieldErrors';

import { createDeal, updateDeal, type Deal } from '../deals.api';
import {
  checkForm,
  createInput,
  emptyForm,
  formOf,
  updateInput,
  type FormErrors,
} from '../lib/form';
import { LIMITS, OPEN_STAGES, STAGE_LABEL } from '../lib/stages';
import ContactsField from './ContactsField.vue';

// Add deal (no `deal`) or Edit deal. Stage and owner are set only when adding: later changes go
// through a move and Reassign. Field errors come from our checks first, then the server's.
const props = withDefaults(
  defineProps<{ open: boolean; deal?: Deal | null; canReassign?: boolean }>(),
  { deal: null, canReassign: false },
);
const emit = defineEmits<{ close: []; saved: [deal: Deal] }>();
const form = ref(emptyForm());
const tried = ref(false);
const create = useMutation(createDeal);
const update = useMutation((deal: Deal) =>
  updateDeal(deal.id, deal.version, updateInput(form.value)),
);
const busy = computed(() => create.loading.value || update.loading.value);
const failure = computed(() => create.error.value ?? update.error.value);
const server = computed(() => ({ ...create.fieldErrors.value, ...update.fieldErrors.value }));
const stages = OPEN_STAGES.map((s) => ({ value: s, label: STAGE_LABEL[s] }));
const KNOWN = ['title', 'amount', 'companyId', 'contactIds', 'expectedCloseOn', 'stage', 'ownerId'];

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    form.value = props.deal ? formOf(props.deal) : emptyForm();
    tried.value = false;
    create.reset();
    update.reset();
  },
);

const local = computed<FormErrors>(() => (tried.value ? checkForm(form.value) : {}));
const err = (key: keyof FormErrors | 'stage' | 'ownerId') =>
  (local.value as Record<string, string | undefined>)[key] ?? server.value[key] ?? null;
const message = computed(() => formMessage(failure.value, KNOWN));
const dirty = computed(() => tried.value || !!form.value.title || !!form.value.amount);

async function submit() {
  tried.value = true;
  if (Object.keys(checkForm(form.value)).length) return;
  const result = props.deal
    ? await update.run(props.deal)
    : await create.run(createInput(form.value));
  if (result.ok) emit('saved', result.data);
}
</script>

<template>
  <LDialog
    :open="open"
    :title="deal ? `Edit ${deal.title}` : 'Add deal'"
    :guarded="dirty"
    @close="emit('close')"
  >
    <form id="deal-form" class="l-stack" novalidate @submit.prevent="submit">
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
      <LInput
        v-model="form.title"
        label="Title"
        required
        :maxlength="LIMITS.title"
        :error="err('title')"
      />
      <LInput
        v-model="form.amount"
        label="Amount"
        inputmode="decimal"
        required
        :error="err('amount')"
      />
      <RecordPicker
        v-model="form.company"
        label="Company"
        :types="['COMPANY']"
        :error="err('companyId')"
      />
      <ContactsField v-model="form.contacts" :error="err('contactIds')" />
      <div class="l-grid-2">
        <LSelect
          v-if="!deal"
          v-model="form.stage"
          label="Stage"
          :options="stages"
          :error="err('stage')"
        />
        <LInput
          v-model="form.expectedCloseOn"
          label="Expected close"
          type="date"
          optional
          :error="err('expectedCloseOn')"
        />
      </div>
      <OwnerPicker v-if="!deal && canReassign" v-model="form.ownerId" :error="err('ownerId')" />
    </form>
    <template #footer>
      <LButton @click="emit('close')">Cancel</LButton>
      <LButton variant="primary" type="submit" form="deal-form" :loading="busy">{{
        deal ? 'Save' : 'Add deal'
      }}</LButton>
    </template>
  </LDialog>
</template>
