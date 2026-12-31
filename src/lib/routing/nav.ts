import type { Component } from 'vue';

import type { PermissionKey } from '../authz/permissions';

/**
 * One entry of a module's <area>.nav.ts. Shown when the user holds `perm` (or it is absent).
 * `ownHome`: shown only to the roles whose home page it is.
 */
export interface NavEntry {
  to: string;
  label: string;
  icon: Component;
  perm?: PermissionKey;
  ownHome?: boolean;
}
