import { Contact } from 'lucide-vue-next';

import type { NavEntry } from '@/lib/registry/types';

export const contactsNav: NavEntry[] = [
  {
    to: '/contacts',
    label: 'Contacts',
    icon: Contact,
    perm: 'contacts:read',
    section: 'customers',
  },
];
