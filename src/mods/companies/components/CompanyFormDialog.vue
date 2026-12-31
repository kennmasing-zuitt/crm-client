<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { OwnerPicker } from '@/components/crm';
import { LButton, LDialog, LInput, LSelect } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { formMessage, type FieldErrors } from '@/lib/forms/fieldErrors';

import { type Company, createCompany, updateCompany } from '../companies.api';
import { INDUSTRY_OPTIONS, SIZE_OPTIONS } from '../lib/display';
import { checkForm, emptyForm, FIELD_KEYS, formOf, LIMITS, toInput } from '../lib/form';

// Add company (no `company`) or Edit company. A taken name lands under the name field; other
// failures show the server's sentence above the actions.
const props = withDefaults(
  defineProps<{ open: boolean; company?: Company | null; withOwner: boolean }>(),
  { company: null },
);
const emit = defineEmits<{ close: []; saved: [company: Company] }>();

const form = ref(emptyForm());
let initial = '';
const local = ref<FieldErrors>({});
const save = useMutation(async (input: ReturnType<typeof toInput>) =>
  props.company
    ? updateCompany(props.company.id, props.company.version, input)
    : createCompany(input),
);
watch(
  () => props.open,
  (open) => {
    if (!open) return;
    form.value = props.company ? formOf(props.company) : emptyForm();
    initial = JSON.stringify(form.value);
    local.value = {};
    save.reset();
  },
  { immediate: true },
);
const dirty = computed(() => JSON.stringify(form.value) !== initial);
const taken = computed(() => save.error.value?.code === 'COMPANY_NAME_TAKEN');
const errors = computed<FieldErrors>(() => ({
  ...save.fieldErrors.value,
  ...(taken.value ? { name: save.error.value!.message } : {}),
  ...local.value,
}));
const message = computed(() => (taken.value ? '' : formMessage(save.error.value, FIELD_KEYS)));
const none = [{ value: '', label: 'None' }];

async function submit() {
  local.value = checkForm(form.value);
  if (Object.keys(local.value).length) return;
  const result = await save.run(toInput(form.value, props.withOwner));
  if (result.ok) emit('saved', result.data);
}
</script>

<template>
  <LDialog
    :open="open"
    :title="company ? 'Edit company' : 'Add company'"
    :guarded="dirty || save.loading.value"
    @close="emit('close')"
  >
    <form id="company-form" class="l-stack" novalidate @submit.prevent="submit">
      <LInput
        v-model="form.name"
        label="Name"
        autocomplete="off"
        :maxlength="LIMITS.name"
        :error="errors.name"
      />
      <LInput
        v-model="form.domain"
        label="Domain"
        optional
        autocomplete="off"
        :maxlength="LIMITS.domain"
        :error="errors.domain"
      />
      <div class="l-grid-2">
        <LSelect
          v-model="form.industry"
          label="Industry"
          optional
          :options="[...none, ...INDUSTRY_OPTIONS]"
          :error="errors.industry"
        />
        <LSelect
          v-model="form.size"
          label="Employees"
          optional
          :options="[...none, ...SIZE_OPTIONS]"
          :error="errors.size"
        />
        <LInput
          v-model="form.city"
          label="City"
          optional
          :maxlength="LIMITS.place"
          :error="errors.city"
        />
        <LInput
          v-model="form.province"
          label="Province"
          optional
          :maxlength="LIMITS.place"
          :error="errors.province"
        />
      </div>
      <LInput
        v-model="form.phone"
        label="Phone"
        type="tel"
        inputmode="tel"
        optional
        :maxlength="LIMITS.phone + 6"
        :error="errors.phone"
      />
      <OwnerPicker v-if="withOwner" v-model="form.ownerId" :error="errors.ownerId" />
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
    </form>
    <template #footer>
      <LButton :disabled="save.loading.value" @click="emit('close')">Cancel</LButton>
      <LButton type="submit" form="company-form" variant="primary" :loading="save.loading.value">
        {{ company ? 'Save' : 'Add company' }}
      </LButton>
    </template>
  </LDialog>
</template>
