<script setup lang="ts">
import { LInput } from '@/components/ui';
import type { FieldErrors } from '@/lib/forms/fieldErrors';

import { LIMITS } from '../lib/display';
import type { AccountForm } from '../lib/form';

defineProps<{ errors: FieldErrors; emailError?: string }>();
const form = defineModel<AccountForm>({ required: true });
</script>

<template>
  <div class="l-stack account-fields">
    <div class="l-grid-2">
      <LInput
        v-model="form.given"
        label="Given name"
        required
        autocomplete="off"
        :maxlength="LIMITS.name"
        :error="errors['name.given']"
      />
      <LInput
        v-model="form.middle"
        label="Middle name"
        autocomplete="off"
        :maxlength="LIMITS.name"
        :error="errors['name.middle']"
      />
      <LInput
        v-model="form.family"
        label="Family name"
        required
        autocomplete="off"
        :maxlength="LIMITS.name"
        :error="errors['name.family']"
      />
      <LInput
        v-model="form.suffix"
        label="Suffix"
        autocomplete="off"
        :maxlength="LIMITS.suffix"
        :error="errors['name.suffix']"
      />
    </div>
    <LInput
      v-model="form.email"
      label="Email"
      type="email"
      inputmode="email"
      required
      autocomplete="off"
      :maxlength="LIMITS.email"
      :error="emailError || errors.email"
    />
  </div>
</template>

<style scoped>
.account-fields {
  max-width: 560px;
}
</style>
