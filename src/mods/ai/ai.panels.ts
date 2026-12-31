import AiSummaryPanel from './components/AiSummaryPanel.vue';

import type { PanelEntry } from '@/lib/registry/types';

export const aiPanels: PanelEntry[] = [
  {
    id: 'assistant',
    title: 'Summary',
    types: ['CONTACT', 'COMPANY', 'DEAL', 'TICKET'],
    requires: 'ai:use',
    order: 40,
    area: 'side',
    component: AiSummaryPanel,
  },
];
