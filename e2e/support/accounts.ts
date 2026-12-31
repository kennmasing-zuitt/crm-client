// The demo accounts created by the server seed: one per role at <role-slug>@crm.local
// (crm-server src/seed/demo.ts and src/mods/users/seed.ts). Nav follows the permission table in
// crm-server src/mods/roles/roleMap.ts.
export interface DemoAccount {
  email: string;
  name: string;
  roleLabel: string;
  /** Where the role lands after sign-in. */
  home: string;
  /** The main navigation, in order. */
  nav: string[];
}

const WITH_AUDIT = ['Accounts', 'Audit', 'Activity', 'Account'];
const own = (home: string) => [home, 'Activity', 'Account'];

export const SUPER_ADMIN: DemoAccount = {
  email: 'super-admin@crm.local',
  name: 'Maria Lourdes Santos',
  roleLabel: 'Super Admin',
  home: '/admin/accounts',
  nav: WITH_AUDIT,
};
export const REGULAR_ADMIN: DemoAccount = {
  email: 'regular-admin@crm.local',
  name: 'Jose Ramon Dela Cruz',
  roleLabel: 'Regular Admin',
  home: '/admin/accounts',
  nav: ['Accounts', 'Activity', 'Account'],
};
export const SUPPORT_ADMIN: DemoAccount = {
  email: 'support-admin@crm.local',
  name: 'Angelica Reyes',
  roleLabel: 'Support Admin',
  home: '/admin/accounts',
  nav: WITH_AUDIT,
};
export const SALES_MANAGER: DemoAccount = {
  email: 'sales-manager@crm.local',
  name: 'Antonio Bautista',
  roleLabel: 'Sales Manager',
  home: '/pipeline',
  nav: own('Pipeline'),
};
export const SALES_REP: DemoAccount = {
  email: 'sales-rep@crm.local',
  name: 'Carmela Villanueva',
  roleLabel: 'Sales Rep',
  home: '/pipeline',
  nav: own('Pipeline'),
};
export const MARKETING: DemoAccount = {
  email: 'marketing@crm.local',
  name: 'Rafael Mendoza',
  roleLabel: 'Marketing',
  home: '/campaigns',
  nav: own('Campaigns'),
};
export const SUPPORT_AGENT: DemoAccount = {
  email: 'support-agent@crm.local',
  name: 'Flordeliza Torres',
  roleLabel: 'Support Agent',
  home: '/tickets',
  nav: own('Tickets'),
};
export const VIEWER: DemoAccount = {
  email: 'viewer@crm.local',
  name: 'Marites Castillo',
  roleLabel: 'Viewer',
  home: '/overview',
  nav: own('Overview'),
};

export const ALL_ACCOUNTS = [
  SUPER_ADMIN,
  REGULAR_ADMIN,
  SUPPORT_ADMIN,
  SALES_MANAGER,
  SALES_REP,
  MARKETING,
  SUPPORT_AGENT,
  VIEWER,
];
