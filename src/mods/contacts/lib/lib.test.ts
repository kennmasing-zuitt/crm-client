import { describe, expect, it } from 'vitest';

import { contact } from '../fixtures/testContact';
import { checkForm } from './checks';
import { formatPhone } from '@/mods/companies/public';
import { emptyForm, formOf, normalisePhone, parseTags, toInput } from './form';
import { filterOf, queryFromState, stateFromQuery } from './views';

describe('contact form', () => {
  it('round-trips a contact into the full ContactInput (update replaces every field)', () => {
    const input = toInput(formOf(contact), true);
    expect(input).toEqual({
      name: { given: 'Maria', middle: 'Lourdes', family: 'Santos', suffix: null },
      email: 'maria@banahaw.ph',
      phone: '+639171234567',
      jobTitle: 'CFO',
      companyId: 'co1',
      ownerId: 'u1',
      lifecycle: 'CUSTOMER',
      source: 'REFERRAL',
      birthDate: '1984-03-09',
      gender: 'FEMALE',
      city: 'Calamba',
      province: 'Laguna',
      country: 'PH',
      tags: ['vip', 'pos'],
    });
  });

  it('keeps a company link the reader may not see (company null, companyId set)', () => {
    const hidden = { ...contact, company: null, companyId: 'co9' };
    expect(toInput(formOf(hidden), false).companyId).toBe('co9');
    const picked = {
      ...formOf(hidden),
      company: { type: 'COMPANY' as const, id: 'co2', title: 'B' },
    };
    expect(toInput(picked, false).companyId).toBe('co2');
  });

  it('sends ownerId only for readers who may assign records', () => {
    expect(toInput(formOf(contact), false)).not.toHaveProperty('ownerId');
    expect(toInput(emptyForm(), true)).not.toHaveProperty('ownerId');
  });

  it('trims, nulls empty optionals, lower-cases the email and upper-cases the country', () => {
    const form = {
      ...emptyForm(),
      given: ' Ana ',
      family: ' Reyes ',
      email: ' Ana@X.PH ',
      country: 'ph',
    };
    const input = toInput(form, false);
    expect(input.name).toEqual({ given: 'Ana', middle: null, family: 'Reyes', suffix: null });
    expect(input.email).toBe('ana@x.ph');
    expect(input.country).toBe('PH');
    expect(input.phone).toBeNull();
    expect(input.companyId).toBeNull();
    expect(input.tags).toEqual([]);
  });

  it('parses tags: trimmed, empty parts dropped, case-insensitive duplicates removed', () => {
    expect(parseTags(' vip, ,POS , Vip,pos')).toEqual(['vip', 'POS']);
  });

  it('strips typing aids from phones', () => {
    expect(normalisePhone('+63 (917) 123-4567')).toBe('+639171234567');
  });
});

describe('contact form checks (the server repeats every one)', () => {
  const today = '2026-12-31';
  it('requires given and family names', () => {
    const errors = checkForm(emptyForm(), today);
    expect(errors['name.given']).toBe('Enter a given name.');
    expect(errors['name.family']).toBe('Enter a family name.');
  });

  it('names the field of each bad value', () => {
    const errors = checkForm(
      {
        ...emptyForm(),
        given: 'A',
        family: 'B',
        email: 'not-an-email',
        phone: '0917 123 4567',
        country: 'PHL',
        birthDate: '2027-01-01',
        tags: Array.from({ length: 21 }, (_, i) => `t${i}`).join(','),
      },
      today,
    );
    expect(Object.keys(errors).sort()).toEqual(['birthDate', 'country', 'email', 'phone', 'tags']);
    expect(errors.tags).toBe('Use at most 20 tags.');
  });

  it('accepts a complete, valid form and a long tag is refused by its length', () => {
    const ok = { ...formOf(contact) };
    expect(checkForm(ok, today)).toEqual({});
    expect(checkForm({ ...ok, tags: 'x'.repeat(31) }, today).tags).toBe(
      'Each tag is at most 30 characters.',
    );
    expect(checkForm({ ...ok, birthDate: today }, today)).toEqual({});
  });
});

describe('list state in the URL', () => {
  it('reads and writes the view and filters, ignoring unknown values', () => {
    const state = stateFromQuery({
      view: 'mine',
      q: 'mar',
      lifecycle: 'NOPE',
      tag: 'vip',
      company: 'co1',
    });
    expect(state).toEqual({
      view: 'mine',
      q: 'mar',
      lifecycle: null,
      ownerId: null,
      companyId: 'co1',
      tag: 'vip',
    });
    expect(queryFromState(state)).toEqual({ view: 'mine', q: 'mar', tag: 'vip', company: 'co1' });
    expect(queryFromState(stateFromQuery({}))).toEqual({});
  });

  it('builds the server filter: q from 2 characters, Mine = the reader over any owner filter', () => {
    const base = stateFromQuery({ q: 'm', owner: 'u9', lifecycle: 'LEAD' });
    expect(filterOf(base, 'me')).toEqual({
      q: null,
      lifecycle: 'LEAD',
      ownerId: 'u9',
      companyId: null,
      tag: null,
    });
    expect(filterOf({ ...base, q: 'ma', view: 'mine' }, 'me')).toMatchObject({
      q: 'ma',
      ownerId: 'me',
    });
  });
});

describe('phone display', () => {
  it('groups PH mobiles and landlines, leaves masked and foreign numbers as returned', () => {
    expect(formatPhone('+639171234567')).toBe('+63 917 123 4567');
    expect(formatPhone('+63281234567')).toBe('+63 2 8123 4567');
    expect(formatPhone('+63495451820')).toBe('+63 49 545 1820');
    expect(formatPhone('+63•••••4567')).toBe('+63•••••4567');
    expect(formatPhone('+14155550100')).toBe('+14155550100');
    expect(formatPhone(null)).toBe('');
  });
});
