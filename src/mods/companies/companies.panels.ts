import type { PanelEntry } from '@/lib/registry/types';

// The company's own sections live on its record page; the "Company" association on a contact
// page is the contacts module's panel (it knows the contact's company).
export const companiesPanels: PanelEntry[] = [];
