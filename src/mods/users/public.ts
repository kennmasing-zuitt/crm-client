// The only file of the users module other modules and the app may import.
import type { OwnerOption } from '@/components/crm/keys';

/**
 * The people a record may be assigned to (`assignableOwners`), for OwnerPicker.
 * TEMPORARY until the users contract with assignableOwners is pulled (s0/platform).
 */
export function loadOwners(): Promise<OwnerOption[]> {
  return Promise.reject(new Error('assignableOwners is not in the pulled contract yet'));
}
