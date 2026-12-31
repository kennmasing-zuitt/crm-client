import type { Component } from 'vue';

export interface ShellNavItem {
  to: string;
  label: string;
  icon: Component;
}
export interface ShellNavGroup {
  key: string;
  label: string | null;
  entries: ShellNavItem[];
}
export interface ShellUser {
  name: string;
  roleLabel: string;
}

/** Only the longest matching entry is current: /admin/accounts/new lights Accounts once. */
export function currentNav(path: string, tos: string[]): string | undefined {
  const matches = (to: string) => path === to || path.startsWith(`${to}/`);
  return tos.filter(matches).sort((a, b) => b.length - a.length)[0];
}

/** Two letters from "Given Family". */
export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}
