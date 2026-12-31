import type { RoleKey } from '@/lib/authz/table';

/**
 * The twelve demo accounts of plan C section 7 (`<local>@crm.local`), seeded by the server in
 * slice 0. Mock mode signs in as the role of the email typed; the e2e suite signs each in live.
 */
export const DEMO_ACCOUNTS: Readonly<Record<string, RoleKey>> = Object.freeze({
  super: 'SUPER_ADMIN',
  regular: 'REGULAR_ADMIN',
  'support-admin': 'SUPPORT_ADMIN',
  manager: 'SALES_MANAGER',
  rep: 'SALES_REP',
  rep2: 'SALES_REP',
  rep3: 'SALES_REP',
  marketing: 'MARKETING',
  agent: 'SUPPORT_AGENT',
  agent2: 'SUPPORT_AGENT',
  agent3: 'SUPPORT_AGENT',
  viewer: 'VIEWER',
});

/** The role of a demo email, or null for any other address. */
export function demoRoleFor(email: string): RoleKey | null {
  const match = /^([a-z0-9-]+)@crm\.local$/.exec(email.trim().toLowerCase());
  return (match && DEMO_ACCOUNTS[match[1]!]) ?? null;
}
