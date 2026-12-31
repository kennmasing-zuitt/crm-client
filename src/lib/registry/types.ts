import type { Component } from 'vue';

import type { PermissionKey } from '@/generated/authz';
import type { RecordType } from '@/generated/schema';

/**
 * Where an entry sits in the left nav. src/app/nav.ts fixes the order and draws work, customers,
 * sales and service as one unlabelled block, then Marketing, Insights and Admin (DECISIONS 17).
 */
export type NavSection =
  'work' | 'customers' | 'sales' | 'service' | 'marketing' | 'insights' | 'admin';

/** One entry of a module's <m>.nav.ts: shown only when the user holds `perm`. */
export interface NavEntry {
  to: string;
  label: string;
  perm: PermissionKey;
  section: NavSection;
  /**
   * Actionable work waiting for this reader (DECISIONS 20: My day and Tickets only, never a
   * total). The shell loads it after sign-in and as the reader moves around; null or 0 shows no
   * figure. `can` is the reader's permission check, for counts only some roles get.
   */
  count?: (can: (key: PermissionKey) => boolean) => Promise<number | null>;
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
