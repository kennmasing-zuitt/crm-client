// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';

import { CRM, type CrmProvides } from '@/components/crm/keys';
import { GraphqlError } from '@/lib/errors/graphqlError';
import { setSession } from '@/mods/auth/public';

import * as api from '../contacts.api';
import ContactsPage from '../pages/ContactsPage.vue';
import ContactFormDialog from './ContactFormDialog.vue';
import ContactProperties from './ContactProperties.vue';
import { contact } from '../fixtures/testContact';

vi.mock('../contacts.api', () => ({
  fetchContacts: vi.fn(),
  countContacts: vi.fn(),
  fetchContact: vi.fn(),
  createContact: vi.fn(),
  updateContact: vi.fn(),
  archiveContact: vi.fn(),
}));
vi.mock('@/mods/companies/public', async (load) => ({
  ...(await load<object>()),
  fetchCompany: vi.fn(async () => ({ id: 'co1', name: 'Banahaw Foods Corp.' })),
}));
const fetchContacts = vi.mocked(api.fetchContacts);
const countContacts = vi.mocked(api.countContacts);
const updateContact = vi.mocked(api.updateContact);
const createContact = vi.mocked(api.createContact);

function crm(held: string[]): CrmProvides {
  return {
    can: (key) => held.includes(key),
    panels: [],
    searchRecords: async () => [],
    loadOwners: async () => [{ id: 'u1', name: 'Andrea Reyes' }],
  };
}
const router = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:p(.*)*', component: { render: () => null } }],
  });

beforeEach(() => {
  localStorage.clear();
  setSession({
    stage: 'FULL',
    me: {
      id: 'me1',
      email: 'manager@crm.local',
      name: {
        given: 'Ramon',
        middle: null,
        family: 'Bautista',
        suffix: null,
        display: 'Ramon Bautista',
      },
      roleKey: 'SALES_MANAGER',
      roleLabel: 'Sales Manager',
      permissions: [],
      lastSignInAt: null,
    },
  });
  fetchContacts.mockResolvedValue({ items: [contact], total: 1, nextCursor: null });
  countContacts.mockImplementation(async (filter) => (filter.ownerId ? 34 : 120));
});
afterEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = '';
});

async function page(held: string[], path = '/contacts') {
  const r = router();
  await r.push(path);
  const w = mount(ContactsPage, {
    attachTo: document.body,
    global: { plugins: [r], provide: { [CRM as symbol]: crm(held) } },
  });
  await flushPromises();
  return { w, r };
}

describe('ContactsPage', () => {
  it('shows the facts line, saved-view counts and rows; writers get Add contact and Log call', async () => {
    const { w } = await page(['contacts:write', 'activities:write']);
    expect(w.find('.l-heading-facts').text()).toBe('120 contacts · 1 in this view');
    const tabs = w.findAll('[role=tab]').map((t) => t.text());
    expect(tabs).toEqual(['All contacts120', 'Mine34', 'Recently active']);
    expect(w.find('tbody').text()).toContain('Maria Lourdes Santos');
    expect(w.find('.l-heading-actions').text()).toBe('Add contact');
    expect(w.find('.l-row-actions button').text()).toBe('Log call');
  });

  it('readers without write keys see no Add contact and no row action', async () => {
    const { w } = await page([]);
    expect(w.find('.l-heading-actions').exists()).toBe(false);
    expect(w.find('.l-row-actions').exists()).toBe(false);
  });

  it("Mine asks the server for the reader's own contacts and keeps the view in the URL", async () => {
    const { w, r } = await page([]);
    await w.findAll('[role=tab]')[1]!.trigger('click');
    await flushPromises();
    expect(r.currentRoute.value.query).toEqual({ view: 'mine' });
    expect(fetchContacts).toHaveBeenLastCalledWith(
      expect.objectContaining({
        filter: { filter: expect.objectContaining({ ownerId: 'me1' }), sort: 'NAME_ASC' },
        cursor: null,
      }),
    );
  });

  it('Recently active (DECISIONS 20) asks for the whole list, most recently active first', async () => {
    const { w, r } = await page([]);
    await w.findAll('[role=tab]')[2]!.trigger('click');
    await flushPromises();
    expect(r.currentRoute.value.query).toEqual({ view: 'recent' });
    expect(fetchContacts).toHaveBeenLastCalledWith(
      expect.objectContaining({
        filter: { filter: expect.objectContaining({ ownerId: null }), sort: 'LAST_ACTIVITY_DESC' },
        cursor: null,
      }),
    );
  });

  it('a filter from the URL shows as a removable chip with the company name', async () => {
    const { w, r } = await page([], '/contacts?company=co1&lifecycle=CUSTOMER');
    const chips = w.findAll('.l-filter-chip').map((c) => c.text());
    expect(chips).toEqual(['Lifecycle: Customer', 'Company: Banahaw Foods Corp.']);
    await w.find('[aria-label="Remove Lifecycle: Customer"]').trigger('click');
    await flushPromises();
    expect(r.currentRoute.value.query).toEqual({ company: 'co1' });
  });

  it('the 32|36 switch makes the table compact and is remembered', async () => {
    const { w } = await page([]);
    expect(w.find('table').classes()).not.toContain('is-compact');
    await w
      .findAll('.l-seg button')
      .find((b) => b.text() === '32')!
      .trigger('click');
    expect(w.find('table').classes()).toContain('is-compact');
    expect(localStorage.getItem('crm.contacts.rows')).toBe('32');
  });

  it('shows the server message when the list fails', async () => {
    fetchContacts.mockRejectedValue(
      GraphqlError.local('FORBIDDEN', 'You do not have access to contacts.'),
    );
    const { w } = await page([]);
    expect(w.find('[role=alert]').text()).toBe('You do not have access to contacts.');
  });
});

function dialog(props: Record<string, unknown>) {
  return mount(ContactFormDialog, {
    attachTo: document.body,
    props: { open: true, withOwner: false, ...props },
    global: { plugins: [router()], provide: { [CRM as symbol]: crm([]) } },
  });
}
const field = (label: string) =>
  document.getElementById(
    [...document.querySelectorAll('label')].find((l) => l.textContent?.startsWith(label))!.htmlFor,
  ) as HTMLInputElement;
const submit = async () => {
  (document.querySelector('#contact-form') as HTMLFormElement).requestSubmit();
  await flushPromises();
};
const errorOf = (label: string) =>
  document.getElementById(`${field(label).id}-err`)?.textContent?.trim();

describe('ContactFormDialog', () => {
  it('checks required names before any call', async () => {
    dialog({});
    await submit();
    expect(createContact).not.toHaveBeenCalled();
    expect(errorOf('Given name')).toBe('Enter a given name.');
  });

  it("puts a taken email under the email field, in the server's words", async () => {
    updateContact.mockRejectedValue(
      GraphqlError.local('CONTACT_EMAIL_TAKEN', 'Another contact already uses this email address.'),
    );
    dialog({ contact });
    await submit();
    expect(updateContact).toHaveBeenCalledWith(
      'c1',
      3,
      expect.objectContaining({ email: 'maria@banahaw.ph' }),
    );
    expect(errorOf('Email')).toBe('Another contact already uses this email address.');
    expect(document.querySelector('.l-modal-body > form > .l-err')).toBeNull();
  });

  it('shows a stale-version refusal above the actions and keeps the dialog open', async () => {
    updateContact.mockRejectedValue(
      GraphqlError.local(
        'VERSION_CONFLICT',
        'This contact was changed by someone else. Reload to see it.',
      ),
    );
    const w = dialog({ contact });
    await submit();
    expect(document.querySelector('form > .l-err')?.textContent?.trim()).toBe(
      'This contact was changed by someone else. Reload to see it.',
    );
    expect(w.emitted('saved')).toBeUndefined();
  });

  it('creates with the trimmed input and emits the saved contact', async () => {
    createContact.mockResolvedValue(contact);
    const w = dialog({});
    field('Given name').value = ' Maria ';
    field('Given name').dispatchEvent(new Event('input'));
    field('Family name').value = 'Santos';
    field('Family name').dispatchEvent(new Event('input'));
    await submit();
    expect(createContact).toHaveBeenCalledWith(
      expect.objectContaining({
        name: { given: 'Maria', middle: null, family: 'Santos', suffix: null },
      }),
    );
    expect(w.emitted('saved')?.[0]).toEqual([contact]);
  });
});

describe('ContactProperties', () => {
  it('shows masked values as returned: no mail or phone links, no birth date, a Masked word', () => {
    const masked = {
      ...contact,
      masked: true,
      email: 'm•••@banahaw.ph',
      phone: '+63•••••4567',
      birthDate: null,
    };
    const w = mount(ContactProperties, {
      props: { contact: masked },
      global: { plugins: [router()] },
    });
    expect(w.find('h2').text()).toContain('Masked');
    expect(w.find('a[href^="mailto:"]').exists()).toBe(false);
    expect(w.find('a[href^="tel:"]').exists()).toBe(false);
    expect(w.text()).toContain('m•••@banahaw.ph');
    expect(w.text()).toContain('+63•••••4567');
    expect(w.findAll('dt').map((d) => d.text())).not.toContain('Birth date');
  });

  it('filters the rows with the field search', async () => {
    const w = mount(ContactProperties, { props: { contact }, global: { plugins: [router()] } });
    await w.find('input[type=search]').setValue('lagu');
    expect(w.findAll('dt').map((d) => d.text())).toEqual(['City']);
  });
});
