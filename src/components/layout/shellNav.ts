/** One nav line: a text label, and a count at the right end when the module supplies one. */
export interface ShellNavItem {
  to: string;
  label: string;
  count?: number | null;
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

const GROUPED = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 0 });

/** A nav count as shown: `1,284`; nothing for a missing or negative count. */
export function formatCount(count: number | null | undefined): string | null {
  if (count === null || count === undefined || !Number.isFinite(count) || count < 0) return null;
  return GROUPED.format(Math.trunc(count));
}
