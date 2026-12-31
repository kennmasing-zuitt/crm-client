// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import { setTransport } from '@/lib/http/client';
import { createMockPost } from '@/lib/http/mockLink';

import { newCondition, newRule, toRule, type DraftCondition, type DraftRule } from '../lib/rule';
import { previewSegment } from '../segments.api';
import { segmentsMocks } from '../segments.mocks';
import ConditionRow from './ConditionRow.vue';
import SegmentBuilder from './SegmentBuilder.vue';

// A host that owns the v-model, as the page does.
function host<T>(component: object, start: T, props: Record<string, unknown> = {}) {
  const model = ref(start);
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(component, {
          ...props,
          modelValue: model.value,
          'onUpdate:modelValue': (v: T) => (model.value = v),
        }),
    }),
  );
  return { wrapper, model };
}
const select = (w: ReturnType<typeof mount>, label: string) =>
  w.find(`select[aria-label="${label}"]`);

describe('condition row', () => {
  it('changing the field keeps an allowed operator and clears the value', async () => {
    const start: DraftCondition = { ...newCondition('CITY'), op: 'CONTAINS', value: 'Cebu' };
    const { wrapper, model } = host(ConditionRow, start, { name: 'Condition 1' });
    await select(wrapper, 'Condition 1 field').setValue('PROVINCE');
    expect(model.value).toMatchObject({ field: 'PROVINCE', op: 'CONTAINS', value: '' });
    await select(wrapper, 'Condition 1 field').setValue('LIFECYCLE');
    expect(model.value).toMatchObject({ field: 'LIFECYCLE', op: 'EQ', value: '' });
  });

  it('draws the value control the operator takes', async () => {
    const { wrapper } = host(ConditionRow, newCondition('LIFECYCLE'), { name: 'Condition 1' });
    expect(select(wrapper, 'Condition 1 value').exists()).toBe(true);
    await select(wrapper, 'Condition 1 operator').setValue('IN');
    expect(wrapper.findAll('input[type=checkbox]')).toHaveLength(4);
    await select(wrapper, 'Condition 1 field').setValue('LAST_ACTIVITY_AT');
    await select(wrapper, 'Condition 1 operator').setValue('WITHIN_DAYS');
    expect(wrapper.find('input[aria-label="Condition 1 days"]').exists()).toBe(true);
    await select(wrapper, 'Condition 1 operator').setValue('IS_EMPTY');
    expect(wrapper.find('.sg-cond-value').element.children).toHaveLength(0);
  });

  it('several choices toggle into values', async () => {
    const start = { ...newCondition('LIFECYCLE'), op: 'IN' as const };
    const { wrapper, model } = host(ConditionRow, start, { name: 'Condition 1' });
    const boxes = wrapper.findAll('input[type=checkbox]');
    await boxes[0]!.setValue(true);
    await boxes[2]!.setValue(true);
    await boxes[0]!.setValue(false);
    expect(model.value.values).toEqual(['CUSTOMER']);
  });
});

describe('segment builder', () => {
  it('adds and removes groups and conditions within the limits', async () => {
    const { wrapper, model } = host<DraftRule>(SegmentBuilder, newRule());
    const button = (text: string) => wrapper.findAll('button').filter((b) => b.text() === text);
    await button('Add group')[0]!.trigger('click');
    expect(model.value.groups).toHaveLength(1);
    await button('Add condition')[1]!.trigger('click');
    expect(model.value.groups[0]!.conditions).toHaveLength(2);
    await wrapper.find('[aria-label="Remove group 1 condition 2"]').trigger('click');
    expect(model.value.groups[0]!.conditions).toHaveLength(1);
    await button('Remove group')[0]!.trigger('click');
    expect(model.value.groups).toHaveLength(0);
    for (let i = 0; i < 5; i++) await button('Add group')[0]!.trigger('click');
    expect(button('Add group')[0]!.attributes('disabled')).toBeDefined();
  });

  it('the rule it builds is accepted by the contract preview', async () => {
    setTransport(createMockPost({ segments: segmentsMocks }));
    const rule = newRule();
    rule.conditions[0] = { ...rule.conditions[0]!, value: 'CUSTOMER' };
    const preview = await previewSegment(toRule(rule)!);
    expect(preview.count).toBeGreaterThanOrEqual(0);
    expect(preview.sample.length).toBeLessThanOrEqual(10);
  });
});
