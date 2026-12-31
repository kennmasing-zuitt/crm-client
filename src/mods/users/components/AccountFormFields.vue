<script setup lang="ts">
import { LInput } from '@/components/ui';
import type { FieldErrors } from '@/lib/forms/fieldErrors';

import { LIMITS } from '../lib/display';
import type { AccountForm } from '../lib/form';

defineProps<{ errors: FieldErrors; emailError?: string; withTeam?: boolean }>();
const form = defineModel<AccountForm>({ required: true });
</script>

<template>
  <div class="l-stack l-form">
    <div class="l-grid-2">
      <LInput
        v-model="form.given"
        label="Given name"
        autocomplete="off"
        :maxlength="LIMITS.name"
        :error="errors['name.given']"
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
        v-model="form.family"
        label="Family name"
        autocomplete="off"
        :maxlength="LIMITS.name"
        :error="errors['name.family']"
      />
      <LInput
        v-model="form.suffix"
        label="Suffix"
        optional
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
      autocomplete="off"
      :maxlength="LIMITS.email"
      :error="emailError || errors.email"
    />
    <LInput
      v-if="withTeam"
      v-model="form.team"
      label="Team"
      autocomplete="off"
      :maxlength="LIMITS.team"
      :error="errors.team"
    />
  </div>
</template>
