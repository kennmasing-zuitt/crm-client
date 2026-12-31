// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';

import LCodeInput from './LCodeInput.vue';

function mountCode(props: Record<string, unknown> = {}) {
  const wrapper = mount(LCodeInput, {
    attachTo: document.body,
    props: {
      modelValue: '',
      'onUpdate:modelValue': (value: string) => void wrapper.setProps({ modelValue: value }),
      ...props,
    },
  });
  return wrapper;
}
const paste = (text: string) => ({ clipboardData: { getData: () => text } });
const values = (wrapper: ReturnType<typeof mountCode>) =>
  wrapper.findAll('input').map((cell) => cell.element.value);

describe('LCodeInput', () => {
  it('renders six numeric cells, each labelled', () => {
    const cells = mountCode().findAll('input');
    expect(cells).toHaveLength(6);
    expect(cells[0]!.attributes('inputmode')).toBe('numeric');
    expect(cells[0]!.attributes('autocomplete')).toBe('one-time-code');
    expect(cells[5]!.attributes('aria-label')).toBe('Digit 6 of 6');
  });

  it('fills every cell when six digits are pasted', async () => {
    const wrapper = mountCode();
    await wrapper.findAll('input')[0]!.trigger('paste', paste('419027'));
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['419027']);
    expect(values(wrapper)).toEqual(['4', '1', '9', '0', '2', '7']);
    expect(wrapper.emitted('complete')).toEqual([['419027']]);
  });

  it('replaces the whole code when six digits are pasted into a later cell', async () => {
    const wrapper = mountCode({ modelValue: '12' });
    await wrapper.findAll('input')[2]!.trigger('paste', paste('419 027'));
    await nextTick();
    expect(values(wrapper)).toEqual(['4', '1', '9', '0', '2', '7']);
  });

  it('ignores a paste with no digits and drops digits past the length', async () => {
    const wrapper = mountCode();
    await wrapper.findAll('input')[0]!.trigger('paste', paste('abc'));
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    await wrapper.findAll('input')[0]!.trigger('paste', paste('12345678'));
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['123456']);
  });

  it('moves to the next cell after a digit is typed', async () => {
    const wrapper = mountCode();
    const cells = wrapper.findAll('input');
    cells[0]!.element.value = '7';
    await cells[0]!.trigger('input');
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['7']);
    expect(document.activeElement).toBe(cells[1]!.element);
    wrapper.unmount();
  });

  it('steps back and clears on Backspace in an empty cell', async () => {
    const wrapper = mountCode({ modelValue: '41' });
    const cells = wrapper.findAll('input');
    await cells[2]!.trigger('keydown', { key: 'Backspace' });
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['4']);
    expect(document.activeElement).toBe(cells[1]!.element);
    wrapper.unmount();
  });

  it('marks every cell invalid and shows the one error line', () => {
    const wrapper = mountCode({ modelValue: '418203', error: 'Code is incorrect or expired' });
    expect(wrapper.findAll('input.is-error')).toHaveLength(6);
    expect(wrapper.find('[role=alert]').text()).toBe('Code is incorrect or expired');
  });
});
