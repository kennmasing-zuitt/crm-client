<script setup lang="ts">
import { computed } from 'vue';

import { OwnerPicker, useCrm } from '@/components/crm';
import { LInput, LSelect, LTextarea } from '@/components/ui';
import type { FieldErrors } from '@/lib/forms/fieldErrors';

import { LIMITS, OUTCOME_LABEL, type ComposerForm, type ComposerKind } from '../lib/compose';

// The fields of one composer tab (DESIGN.md record page; a1 contact.html): labels only.
const props = defineProps<{ kind: ComposerKind; errors: FieldErrors }>();
const form = defineModel<ComposerForm>('form', { required: true });
const { can } = useCrm();

const outcomes = Object.entries(OUTCOME_LABEL).map(([value, label]) => ({ value, label }));
const directions = computed(() =>
  props.kind === 'EMAIL'
    ? [
        { value: 'OUT', label: 'Sent' },
        { value: 'IN', label: 'Received' },
      ]
    : [
        { value: 'OUT', label: 'Outgoing' },
        { value: 'IN', label: 'Incoming' },
      ],
);
const typed = computed(() => ['EMAIL', 'MEETING', 'TASK'].includes(props.kind));
const timed = computed(() => props.kind !== 'TASK');
const lasting = computed(() => props.kind === 'CALL' || props.kind === 'MEETING');
const notesLabel = computed(() =>
  props.kind === 'NOTE' ? 'Note' : props.kind === 'EMAIL' ? 'Body' : 'Notes',
);
</script>

<template>
  <div class="a-fields" :data-kind="kind">
    <div v-if="kind === 'CALL'" class="a-fields-row">
      <LSelect
        v-model="form.callOutcome"
        label="Outcome"
        :options="outcomes"
        :error="errors.callOutcome"
      />
      <LSelect
        v-model="form.direction"
        label="Direction"
        :options="directions"
        :error="errors.direction"
      />
    </div>
    <LInput
      v-if="typed"
      v-model="form.subject"
      label="Subject"
      :maxlength="LIMITS.subject"
      :error="errors.subject"
    />
    <div v-if="kind === 'EMAIL'" class="a-fields-row">
      <LSelect
        v-model="form.direction"
        label="Direction"
        :options="directions"
        :error="errors.direction"
      />
      <LInput v-model="form.when" label="When" type="datetime-local" :error="errors.occurredAt" />
    </div>
    <div v-else-if="timed && kind !== 'NOTE'" class="a-fields-row">
      <LInput
        v-if="lasting"
        v-model="form.durationMin"
        label="Duration"
        suffix="min"
        inputmode="numeric"
        optional
        :error="errors.durationMin"
      />
      <LInput v-model="form.when" label="When" type="datetime-local" :error="errors.occurredAt" />
    </div>
    <div v-if="kind === 'TASK'" class="a-fields-row">
      <LInput v-model="form.dueOn" label="Due" type="date" :error="errors.dueOn" />
      <OwnerPicker
        v-if="can('deals:reassign')"
        v-model="form.assigneeId"
        label="Assignee"
        :error="errors.assigneeId"
      />
    </div>
    <LTextarea
      v-model="form.body"
      :label="notesLabel"
      :rows="kind === 'NOTE' ? 4 : 3"
      :maxlength="LIMITS.body"
      :optional="kind !== 'NOTE'"
      :error="errors.body"
    />
    <div v-if="kind === 'NOTE'" class="a-fields-row">
      <LInput v-model="form.when" label="When" type="datetime-local" :error="errors.occurredAt" />
    </div>
    <div v-if="lasting" class="a-fields-row">
      <LInput
        v-model="form.followUpOn"
        label="Follow-up"
        type="date"
        optional
        :error="errors.followUpOn"
      />
    </div>
  </div>
</template>
