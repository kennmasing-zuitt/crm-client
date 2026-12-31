import ContactCompanyPanel from './components/ContactCompanyPanel.vue';
import RelatedContactsPanel from './components/RelatedContactsPanel.vue';

import type { PanelEntry } from '@/lib/registry/types';

// Associations (a1 contact.html, right pane): Company first, then the deals (20) and tickets
// (30) panels of their modules, then the other people at the company.
export const contactsPanels: PanelEntry[] = [
  {
    id: 'contact-company',
    title: 'Company',
    types: ['CONTACT'],
    requires: 'companies:read',
    order: 10,
    area: 'side',
    component: ContactCompanyPanel,
  },
  {
    id: 'company-contacts',
    title: 'Contacts',
    types: ['COMPANY'],
    requires: 'contacts:read',
    order: 10,
    area: 'side',
    component: RelatedContactsPanel,
  },
  {
    id: 'contact-colleagues',
    title: 'Contacts at company',
    types: ['CONTACT'],
    requires: 'contacts:read',
    order: 40,
    area: 'side',
    component: RelatedContactsPanel,
  },
];
