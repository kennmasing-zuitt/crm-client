import type { Component } from 'vue';

import type { PermissionKey } from '@/generated/authz';
import type { RecordType } from '@/generated/schema';

/** Where an entry sits in the left nav. The order of sections is fixed in src/app/nav.ts. */
export type NavSection =
  'work' | 'customers' | 'sales' | 'service' | 'marketing' | 'reports' | 'admin';

/** One entry of a module's <m>.nav.ts: shown only when the user holds `perm`. */
export interface NavEntry {
  to: string;
  label: string;
  icon: Component;
  perm: PermissionKey;
  section: NavSection;
}

/** A record we can point at, as the contract's RecordRef. */
export interface RecordRefLike {
  type: RecordType;
  id: string;
}

/**
 * One entry of a module's <m>.panels.ts. <RecordPanels :record> shows it on record pages of the
 * listed `types` when the user holds `requires`. The component receives `record` as a prop.
 */
export interface PanelEntry {
  id: string;
  title: string;
  types: readonly RecordType[];
  requires: PermissionKey;
  /** Lower first. */
  order: number;
  /** 'side' = associations pane; 'main' = centre column above the timeline. */
  area: 'side' | 'main';
  component: Component;
}
