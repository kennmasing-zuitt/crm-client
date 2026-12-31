import LogPanel from './components/LogPanel.vue';

import type { PanelEntry } from '@/lib/registry/types';

export const activitiesPanels: PanelEntry[] = [
  {
    id: 'log',
    title: 'Log',
    types: ['CONTACT', 'COMPANY', 'DEAL', 'TICKET'],
    requires: 'activities:write',
    order: 10,
    area: 'main',
    component: LogPanel,
  },
];
