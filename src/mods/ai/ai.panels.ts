import AssistantPanel from './components/AssistantPanel.vue';

import type { PanelEntry } from '@/lib/registry/types';

export const aiPanels: PanelEntry[] = [
  {
    id: 'assistant',
    title: 'Assistant',
    types: ['CONTACT', 'COMPANY', 'DEAL', 'TICKET'],
    requires: 'ai:use',
    order: 40,
    area: 'side',
    component: AssistantPanel,
  },
];
