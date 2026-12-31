<script setup lang="ts">
import { OwnerPicker, RecordPicker } from '@/components/crm';
import { LInput, LSelect } from '@/components/ui';
import type { FieldErrors } from '@/lib/forms/fieldErrors';

import { GENDER_OPTIONS, LIFECYCLE_OPTIONS, SOURCE_OPTIONS } from '../lib/display';
import { LIMITS, type ContactForm } from '../lib/form';

// The rest of the contact dialog: company, owner (only for readers who may assign records),
// lifecycle, source, demographics and tags.
defineProps<{ errors: FieldErrors; withOwner: boolean }>();
const form = defineModel<ContactForm>({ required: true });
const none = (label: string) => [{ value: '', label }];
</script>

<template>
  <RecordPicker
    v-model="form.company"
    label="Company"
    :types="['COMPANY']"
    :error="errors.companyId"
  />
  <OwnerPicker v-if="withOwner" v-model="form.ownerId" :error="errors.ownerId" />
  <div class="l-grid-2">
    <LSelect
      v-model="form.lifecycle"
      label="Lifecycle"
      :options="LIFECYCLE_OPTIONS"
      :error="errors.lifecycle"
    />
    <LSelect
      v-model="form.source"
      label="Source"
      optional
      :options="[...none('None'), ...SOURCE_OPTIONS]"
      :error="errors.source"
    />
    <LInput
      v-model="form.birthDate"
      label="Birth date"
      type="date"
      optional
      :error="errors.birthDate"
    />
    <LSelect
      v-model="form.gender"
      label="Gender"
      optional
      :options="[...none('None'), ...GENDER_OPTIONS]"
      :error="errors.gender"
    />
    <LInput
      v-model="form.city"
      label="City"
      optional
      autocomplete="off"
      :maxlength="LIMITS.place"
      :error="errors.city"
    />
    <LInput
      v-model="form.province"
      label="Province"
      optional
      autocomplete="off"
      :maxlength="LIMITS.place"
      :error="errors.province"
    />
  </div>
  <div class="l-grid-2">
    <LInput
      v-model="form.country"
      label="Country"
      autocomplete="off"
      :maxlength="LIMITS.country"
      :error="errors.country"
    />
    <LInput v-model="form.tags" label="Tags" optional autocomplete="off" :error="errors.tags" />
  </div>
</template>
