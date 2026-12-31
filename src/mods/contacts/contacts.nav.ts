import type { NavEntry } from '@/lib/registry/types';

export const contactsNav: NavEntry[] = [
  {
    to: '/contacts',
    label: 'Contacts',
    perm: 'contacts:read',
    section: 'customers',
  },
];
