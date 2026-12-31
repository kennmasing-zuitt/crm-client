import type { InjectionKey } from 'vue';

import type { PermissionKey } from '@/lib/authz/table';
import type { PanelEntry, RecordRefLike } from '@/lib/registry/types';
import type { RecordType } from '@/generated/schema';

// What the shared CRM components need from the app, provided once by App.vue. Components cannot
// import modules or the app (dependency-cruiser), so the app hands them these.

/** One search hit, as RecordPicker shows it. */
export interface RecordHit extends RecordRefLike {
  title: string;
  /** One quiet fact under the title (company, email, stage). */
  meta?: string | null;
}
export type RecordSearch = (q: string, types: readonly RecordType[]) => Promise<RecordHit[]>;

/** One person a record can be assigned to. */
export interface OwnerOption {
  id: string;
  name: string;
  team?: string | null;
}
export type OwnerSource = () => Promise<OwnerOption[]>;

export interface CrmProvides {
  can: (key: PermissionKey) => boolean;
  panels: readonly PanelEntry[];
  searchRecords: RecordSearch;
  loadOwners: OwnerSource;
}

export const CRM: InjectionKey<CrmProvides> = Symbol('crm');
