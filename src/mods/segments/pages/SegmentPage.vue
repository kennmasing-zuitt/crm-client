<script setup lang="ts">
import { computed, ref } from 'vue';

import { LButton, LDataRow, LDialog, LInput, PageHeading, type HeadingFact } from '@/components/ui';
import { formatDateTime } from '@/lib/format/dates';
import { useCan } from '@/mods/roles/public';

import SegmentBuilder from '../components/SegmentBuilder.vue';
import SegmentPreview from '../components/SegmentPreview.vue';
import { LIMITS, ruleSize } from '../lib/rule';
import { useSegmentForm } from '../lib/useSegmentForm';
import '../styles/segments.css';

// Segment builder (/segments/new and /segments/:id): name, AND/OR rule, live preview count.
// Readers without segments:write see the same builder, disabled.
const props = defineProps<{ id?: string }>();
const can = useCan();
const id = computed(() => (props.id && props.id !== 'new' ? props.id : null));
const form = useSegmentForm(id);
const writable = computed(() => can('segments:write'));
const confirming = ref(false);
const nameError = computed(() => form.save.fieldErrors.value.name);

const title = computed(() => {
  if (!id.value) return 'New segment';
  return form.segment.value?.name ?? (form.loaded.error.value ? 'Segment' : 'Loading');
});
const facts = computed<HeadingFact[] | undefined>(() => {
  const s = form.segment.value;
  if (!s) return undefined;
  // No stored count here: lastCount is as of the last evaluation and can differ from the live
  // Preview count beside it (two "contacts" figures that disagree); the list keeps lastCount.
  return [{ value: ruleSize(s.rule) }, { lead: 'Owner', value: s.owner.name }];
});
// A refused delete (SEGMENT_IN_USE, VERSION_CONFLICT) keeps the dialog open with the reason.
const destroy = () => form.destroy();
</script>

<template>
  <div class="l-page">
    <PageHeading :title="title" :facts="facts" :record="Boolean(id)">
      <template v-if="writable" #actions>
        <LButton v-if="form.segment.value" @click="confirming = true">Delete</LButton>
        <LButton
          variant="primary"
          :disabled="!form.canSave.value"
          :loading="form.save.loading.value"
          @click="form.submit()"
        >
          Save
        </LButton>
      </template>
    </PageHeading>
    <p v-if="form.loaded.error.value" class="l-err" role="alert">
      {{ form.loaded.error.value.message }}
    </p>
    <div v-if="!id || form.segment.value" class="sg-layout">
      <form class="l-stack" novalidate @submit.prevent="form.submit()">
        <fieldset class="l-stack" :disabled="!writable">
          <div class="l-form">
            <LInput
              v-model="form.name.value"
              label="Name"
              :maxlength="LIMITS.name"
              :error="nameError"
            />
          </div>
          <section class="l-stack l-stack-sm" aria-labelledby="sg-rule">
            <h2 id="sg-rule" class="t-section">Rule</h2>
            <SegmentBuilder v-model="form.rule.value" />
          </section>
        </fieldset>
        <p v-if="form.message.value" class="l-err" role="alert">{{ form.message.value }}</p>
      </form>
      <aside class="sg-aside l-stack">
        <SegmentPreview :rule="form.input.value" />
        <dl v-if="form.segment.value" class="l-datarows">
          <LDataRow label="Created" :value="formatDateTime(form.segment.value.createdAt)" />
          <LDataRow label="Updated" :value="formatDateTime(form.segment.value.updatedAt)" />
          <LDataRow
            v-if="form.segment.value.lastEvaluatedAt"
            label="Last evaluated"
            :value="formatDateTime(form.segment.value.lastEvaluatedAt)"
          />
        </dl>
      </aside>
    </div>
    <LDialog
      :open="confirming"
      :title="`Delete ${form.segment.value?.name}?`"
      @close="confirming = false"
    >
      <p v-if="form.remove.error.value" class="l-err" role="alert">
        {{ form.remove.error.value.message }}
      </p>
      <template #footer>
        <LButton @click="confirming = false">Cancel</LButton>
        <LButton variant="danger" :loading="form.remove.loading.value" @click="destroy"
          >Delete</LButton
        >
      </template>
    </LDialog>
  </div>
</template>
