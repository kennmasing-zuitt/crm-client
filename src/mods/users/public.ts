// The only file of the users module other modules and the app may import.
import type { OwnerOption } from '@/components/crm/keys';

import { fetchAssignableOwners } from './users.api';

/** The people a record may be assigned to (`assignableOwners`), for OwnerPicker. */
export async function loadOwners(): Promise<OwnerOption[]> {
  const owners = await fetchAssignableOwners();
  return owners.map(({ id, name, team }) => ({ id, name, team: team ?? null }));
}
