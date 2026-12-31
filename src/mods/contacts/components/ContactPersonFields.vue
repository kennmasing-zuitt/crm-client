<script setup lang="ts">
import { LInput } from '@/components/ui';
import type { FieldErrors } from '@/lib/forms/fieldErrors';

import { LIMITS, type ContactForm } from '../lib/form';

// The person part of the contact dialog: name, email, phone and job title.
defineProps<{ errors: FieldErrors }>();
const form = defineModel<ContactForm>({ required: true });
</script>

<template>
  <div class="l-grid-2">
    <LInput
      v-model="form.given"
      label="Given name"
      autocomplete="off"
      :maxlength="LIMITS.name"
      :error="errors['name.given']"
    />
    <LInput
      v-model="form.family"
      label="Family name"
      autocomplete="off"
      :maxlength="LIMITS.name"
      :error="errors['name.family']"
    />
    <LInput
      v-model="form.middle"
      label="Middle name"
      optional
      autocomplete="off"
      :maxlength="LIMITS.name"
      :error="errors['name.middle']"
    />
    <LInput
      v-model="form.suffix"
      label="Suffix"
      optional
      autocomplete="off"
      :error="errors['name.suffix']"
    />
    <LInput
      v-model="form.email"
      label="Email"
      type="email"
      inputmode="email"
      optional
      autocomplete="off"
      :maxlength="LIMITS.email"
      :error="errors.email"
    />
    <LInput
      v-model="form.phone"
      label="Phone"
      type="tel"
      inputmode="tel"
      optional
      autocomplete="off"
      :maxlength="LIMITS.phone + 6"
      :error="errors.phone"
    />
  </div>
  <LInput
    v-model="form.jobTitle"
    label="Job title"
    optional
    autocomplete="off"
    :maxlength="LIMITS.jobTitle"
    :error="errors.jobTitle"
  />
</template>
