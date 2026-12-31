<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { StepUpDialog } from '@/components/crm';
import { LButton, LDataRow, LInput, LSpinner, PageHeading, useToast } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { useQuery } from '@/lib/async/useQuery';
import { useStepUp } from '@/lib/async/useStepUp';
import { formMessage } from '@/lib/forms/fieldErrors';
import { formatDateTime } from '@/lib/format/dates';

import { fetchSecuritySettings, type SecuritySettings, updateSecuritySettings } from '../auth.api';

// Bounds from the contract (SecuritySettingsInput); the server checks them again.
const FIELDS = [
  { key: 'idleMinutes', label: 'Idle sign-out (minutes)', min: 15, max: 480 },
  { key: 'lockoutThreshold', label: 'Failed tries before lock', min: 3, max: 10 },
  { key: 'lockoutMinutes', label: 'Lock length (minutes)', min: 5, max: 60 },
] as const;
type Key = (typeof FIELDS)[number]['key'];

const query = useQuery(fetchSecuritySettings);
const settings = ref<SecuritySettings>();
const form = ref<Record<Key, string>>({
  idleMinutes: '',
  lockoutThreshold: '',
  lockoutMinutes: '',
});
watch(query.data, (loaded) => loaded && load(loaded), { immediate: true });
function load(loaded: SecuritySettings) {
  settings.value = loaded;
  for (const f of FIELDS) form.value[f.key] = String(loaded[f.key]);
}

const save = useMutation(updateSecuritySettings);
const stepUp = useStepUp();
const toast = useToast();

const errors = computed(() => {
  const out: Partial<Record<Key, string>> = {};
  for (const f of FIELDS) {
    const value = Number(form.value[f.key]);
    if (!Number.isInteger(value) || value < f.min || value > f.max) {
      out[f.key] = `Enter a whole number from ${f.min} to ${f.max}.`;
    }
    out[f.key] ??= save.fieldErrors.value[f.key];
  }
  return out;
});
const valid = computed(() => FIELDS.every((f) => !errors.value[f.key]));
const changed = computed(() =>
  FIELDS.some((f) => settings.value && Number(form.value[f.key]) !== settings.value[f.key]),
);
const message = computed(() =>
  formMessage(save.error.value, ['idleMinutes', 'lockoutThreshold', 'lockoutMinutes']),
);
const conflict = computed(() => save.error.value?.code === 'VERSION_CONFLICT');

async function submit() {
  const current = settings.value;
  if (!current || !valid.value) return;
  const input = {
    idleMinutes: Number(form.value.idleMinutes),
    lockoutThreshold: Number(form.value.lockoutThreshold),
    lockoutMinutes: Number(form.value.lockoutMinutes),
  };
  // Always a step-up write: the first try without a code makes the server ask for one.
  const result = await stepUp.guard((code) => save.run(input, current.version, code), {
    clear: save.reset,
  });
  if (!result?.ok) return;
  load(result.data);
  toast.push({ tone: 'success', text: 'Security settings saved.' });
}
async function reload() {
  save.reset();
  await query.refetch();
}
</script>

<template>
  <div class="l-page">
    <PageHeading title="Security" />
    <p v-if="query.error.value" class="l-err" role="alert">{{ query.error.value.message }}</p>
    <LSpinner v-else-if="!settings" />
    <form v-else class="l-stack l-form" novalidate @submit.prevent="submit">
      <LInput
        v-for="f in FIELDS"
        :key="f.key"
        v-model="form[f.key]"
        :label="f.label"
        inputmode="numeric"
        :maxlength="3"
        :error="errors[f.key]"
      />
      <dl class="l-datarows">
        <LDataRow
          label="Last saved"
          :value="settings.updatedAt ? formatDateTime(settings.updatedAt) : 'Never'"
        />
      </dl>
      <p v-if="message" class="l-err" role="alert">{{ message }}</p>
      <div class="l-row">
        <LButton
          type="submit"
          variant="primary"
          :loading="save.loading.value"
          :disabled="!valid || !changed"
        >
          Save
        </LButton>
        <LButton v-if="conflict" @click="reload">Load latest</LButton>
      </div>
    </form>
    <StepUpDialog :state="stepUp" />
  </div>
</template>
