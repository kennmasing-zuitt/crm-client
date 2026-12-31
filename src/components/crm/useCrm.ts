import { inject } from 'vue';

import { CRM, type CrmProvides } from './keys';

/** The app's CRM services (App.vue provides them); a clear error when used outside the app. */
export function useCrm(): CrmProvides {
  const crm = inject(CRM, null);
  if (!crm) throw new Error('CRM components need the app provider (App.vue provide(CRM, ...)).');
  return crm;
}
