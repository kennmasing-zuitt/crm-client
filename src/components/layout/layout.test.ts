// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import AppShell from './AppShell.vue';
import NavList from './NavList.vue';
import { formatCount } from './shellNav';

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
});
const groups = [
  {
    key: 'work',
    label: null,
    entries: [
      { to: '/today', label: 'My day', count: 7 },
      { to: '/contacts', label: 'Contacts', count: 1284 },
      { to: '/tickets', label: 'Tickets' },
    ],
  },
  { key: 'marketing', label: 'Marketing', entries: [{ to: '/segments', label: 'Segments' }] },
];

describe('NavList (text-only a1 nav, DECISIONS 17)', () => {
  it('draws labels with right-aligned counts where given, section labels, and no icons', async () => {
    await router.push('/contacts/c1');
    const w = mount(NavList, {
      props: { groups, productName: 'Tanglaw CRM' },
      global: { plugins: [router] },
    });
    expect(w.find('svg').exists()).toBe(false);
    expect(w.findAll('.l-nav-label').map((l) => l.text())).toEqual(['Marketing']);
    const links = w.findAll('.l-nav-group a');
    expect(links.map((a) => a.find('.l-nav-text').text())).toEqual([
      'My day',
      'Contacts',
      'Tickets',
      'Segments',
    ]);
    expect(
      links.map((a) => a.find('.l-nav-count').exists() && a.get('.l-nav-count').text()),
    ).toEqual(['7', '1,284', false, false]);
    expect(links[1]!.attributes('aria-current')).toBe('page');
    expect(links.map((a) => a.attributes('aria-label') ?? null)).toEqual([
      'My day, 7',
      'Contacts, 1,284',
      null,
      null,
    ]);
  });

  it('formatCount groups thousands and drops missing or negative counts', () => {
    expect(formatCount(1284)).toBe('1,284');
    expect(formatCount(0)).toBe('0');
    expect(formatCount(12.7)).toBe('12');
    for (const none of [null, undefined, -1, Number.NaN]) expect(formatCount(none)).toBeNull();
  });
});

describe('AppShell top bar', () => {
  it('the search field carries no key caps: shortcuts live in the palette', async () => {
    const w = mount(AppShell, {
      props: { groups, productName: 'Tanglaw CRM' },
      global: { plugins: [router] },
    });
    const search = w.get('.l-search');
    expect(search.text()).toBe('Search');
    expect(search.find('.l-keycap').exists()).toBe(false);
    expect(search.attributes('aria-keyshortcuts')).toBe('/ Meta+K Control+K');
    await search.trigger('click');
    expect(w.emitted('search')).toHaveLength(1);
  });
});
