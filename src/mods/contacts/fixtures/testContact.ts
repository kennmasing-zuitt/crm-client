// One fully filled contact for unit tests.
import type { Contact } from '../contacts.api';

export const contact: Contact = {
  id: 'c1',
  name: {
    given: 'Maria',
    middle: 'Lourdes',
    family: 'Santos',
    suffix: null,
    display: 'Maria Lourdes Santos',
  },
  email: 'maria@banahaw.ph',
  phone: '+639171234567',
  jobTitle: 'CFO',
  companyId: 'co1',
  company: { type: 'COMPANY', id: 'co1', title: 'Banahaw Foods Corp.' },
  owner: { id: 'u1', name: 'Andrea Reyes' },
  lifecycle: 'CUSTOMER',
  source: 'REFERRAL',
  birthDate: '1984-03-09',
  gender: 'FEMALE',
  city: 'Calamba',
  province: 'Laguna',
  country: 'PH',
  tags: ['vip', 'pos'],
  masked: false,
  lastActivityAt: '2026-12-29T03:20:00.000Z',
  archived: false,
  version: 3,
  createdAt: '2026-11-03T00:00:00.000Z',
  updatedAt: '2026-12-29T03:20:00.000Z',
};
