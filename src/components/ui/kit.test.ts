// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import LCodeInput from './LCodeInput.vue';
import LInput from './LInput.vue';
import LTable from './LTable.vue';

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
});

describe('form fields: labels only, the name on the input itself (LESSONS rule 37)', () => {
  it('LInput is named by its label and shows the error under it', () => {
    const w = mount(LInput, { props: { label: 'Email', error: 'Enter an email address.' } });
    const input = w.get('input');
    expect(w.get(`label[for="${input.attributes('id')}"]`).text()).toBe('Email');
    expect(input.attributes('aria-invalid')).toBe('true');
    expect(w.get('[role=alert]').text()).toBe('Enter an email address.');
  });

  it('LInput passes min and max to a date input, and leaves them off when not given', () => {
    const w = mount(LInput, {
      props: { label: 'Close date', type: 'date', min: '2026-12-01', max: '2026-12-31' },
    });
    expect(w.get('input').attributes()).toMatchObject({ min: '2026-12-01', max: '2026-12-31' });
    const plain = mount(LInput, { props: { label: 'Name' } })
      .get('input')
      .attributes();
    expect(plain.min).toBeUndefined();
    expect(plain.max).toBeUndefined();
  });

  it('LCodeInput is one numeric one-time-code field that keeps digits only', async () => {
    const w = mount(LCodeInput, {
      props: {
        modelValue: '',
        'onUpdate:modelValue': (v: string) => w.setProps({ modelValue: v }),
      },
    });
    const input = w.get('input');
    expect(w.findAll('input')).toHaveLength(1);
    expect(input.attributes('inputmode')).toBe('numeric');
    expect(input.attributes('autocomplete')).toBe('one-time-code');
    expect(w.get(`label[for="${input.attributes('id')}"]`).text()).toBe('Code');
    await input.setValue('41 9a02');
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['41902']);
    expect(w.emitted('complete')).toBeUndefined();
    await input.setValue('4190275');
    expect(w.emitted('complete')).toEqual([['419027']]);
  });
});

describe('LTable', () => {
  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'value', label: 'Value', numeric: true },
  ];
  const rows = [{ id: 'd1', name: 'Fleet renewal', value: '₱1,240,000.00' }];

  it('right-aligns numeric columns and links the first cell', async () => {
    const w = mount(LTable, {
      props: {
        columns,
        rows,
        rowKey: (r: unknown) => (r as { id: string }).id,
        rowTo: (r: unknown) => `/deals/${(r as { id: string }).id}`,
        empty: 'No deals',
        label: 'Deals',
      },
      global: { plugins: [router] },
    });
    expect(w.get('th.t-num').text()).toBe('Value');
    expect(w.findAll('td')[1]!.classes()).toContain('t-num');
    expect(w.get('td a').attributes('href')).toBe('/deals/d1');
  });

  it('shows the headers and one plain row when empty', () => {
    const w = mount(LTable, {
      props: { columns, rows: [], rowKey: () => '', empty: 'No deals', label: 'Deals' },
      global: { plugins: [router] },
    });
    expect(w.findAll('th')).toHaveLength(2);
    expect(w.get('tbody td').text()).toBe('No deals');
    expect(w.get('tbody td').attributes('colspan')).toBe('2');
  });
});
