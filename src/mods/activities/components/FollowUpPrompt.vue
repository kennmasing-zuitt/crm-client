<script setup lang="ts">
import { computed, ref } from 'vue';

import { LButton, LInput, useToast } from '@/components/ui';
import { useMutation } from '@/lib/async/useMutation';
import { manilaDateKey } from '@/lib/format/dates';
import { formMessage } from '@/lib/forms/fieldErrors';

import { logActivity, type ActivityRow } from '../activities.api';
import { followUpInput } from '../lib/followUp';
import { followUpChoices, shortDay } from '../lib/words';
import '../composer.css';

// "Follow up?" after a call is logged or a task is done (DESIGN.md: asked in the same place).
// A date makes an open task with the same links; "No follow-up" closes the prompt.
const props = defineProps<{ source: ActivityRow; title: string }>();
const emit = defineEmits<{ done: [task: ActivityRow | null] }>();
const { push } = useToast();
const now = new Date();
const choices = followUpChoices(now);
const other = ref('');
const today = manilaDateKey(now);
const save = useMutation(logActivity);
const otherError = computed(() =>
  other.value && other.value < today ? 'Must be today or later.' : '',
);
const message = computed(() => formMessage(save.error.value, []));

async function add(dueOn: string) {
  if (!dueOn || dueOn < today) return;
  const result = await save.run(followUpInput(props.source, dueOn));
  if (!result.ok) return;
  push({ tone: 'success', text: `Follow-up task ${shortDay(dueOn)}` });
  emit('done', result.data);
}
</script>

<template>
  <section class="a-prompt" :aria-label="`${title}. Follow up?`" data-follow-up-prompt>
    <p class="a-prompt-head">
      <b>{{ title }}</b><span class="l-muted">Follow up?</span>
    </p>
    <div class="a-prompt-row">
      <LButton
        v-for="day in choices"
        :key="day"
        size="sm"
        :disabled="save.loading.value"
        @click="add(day)"
        >{{ shortDay(day) }}</LButton
      >
      <form class="a-prompt-other" @submit.prevent="add(other)">
        <LInput
          v-model="other"
          aria-label="Follow-up date"
          type="date"
          size="sm"
          :error="otherError"
        />
        <LButton size="sm" type="submit" :disabled="!other || !!otherError">Add</LButton>
      </form>
      <LButton variant="ghost" size="sm" @click="emit('done', null)">No follow-up</LButton>
    </div>
    <p v-if="message" class="l-err" role="alert">{{ message }}</p>
  </section>
</template>
