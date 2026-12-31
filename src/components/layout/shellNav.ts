import type { Component } from 'vue';

export interface ShellNavItem {
  to: string;
  label: string;
  icon: Component;
}
export interface ShellUser {
  name: string;
  roleLabel: string;
}

/** Slots in the phone tab bar before the rest moves into the More sheet. */
export const TAB_SLOTS = 4;

/** Only the longest matching entry is current: /account/activity lights Activity, not Account too. */
export function currentNav(path: string, tos: string[]): string | undefined {
  const matches = (to: string) =>
    to === '/' ? path === '/' : path === to || path.startsWith(`${to}/`);
  return tos.filter(matches).sort((a, b) => b.length - a.length)[0];
}

/** Two avatar letters from "Family, Given" or "Given Family". */
export function initialsOf(name: string): string {
  const [family = '', given = ''] = name.split(',').map((part) => part.trim());
  const pair = given ? [given, family] : family.split(/\s+/);
  return pair
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}
