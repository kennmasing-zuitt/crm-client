// The twelve demo accounts the server seeds (plan C section 7; crm-server
// src/shared/seed/demo.ts), each pre-enrolled. `nav` is the main navigation in order, read by hand
// from plan C section 4 (the same oracle as src/app/nav.test.ts, kept separate on purpose).
export interface DemoAccount {
  email: string;
  name: string;
  roleLabel: string;
  /** Where the role lands after sign-in. */
  home: string;
  nav: string[];
}

// Blocks (DECISIONS 17): work (no label), Marketing, Insights (Forecast, Reports), Admin.
const ADMIN_BASE = ['My day', 'Tasks', 'Contacts', 'Companies', 'Pipeline', 'Tickets'];
const MARKETING_NAV = ['Segments', 'Campaigns', 'Outbox'];
const INSIGHTS = ['Forecast', 'Reports'];
const SALES = ['My day', 'Tasks', 'Contacts', 'Companies', 'Pipeline', 'Forecast'];
const SUPER_NAV = [
  ...ADMIN_BASE,
  ...MARKETING_NAV,
  ...INSIGHTS,
  'Accounts',
  'Routing',
  'Security',
  'Audit',
];
const REGULAR_NAV = [...ADMIN_BASE, ...MARKETING_NAV, ...INSIGHTS, 'Accounts', 'Routing'];
const SUPPORT_ADMIN_NAV = [...ADMIN_BASE, ...MARKETING_NAV, ...INSIGHTS, 'Accounts'];

const account = (
  local: string,
  name: string,
  roleLabel: string,
  home: string,
  nav: string[],
): DemoAccount => ({ email: `${local}@crm.local`, name, roleLabel, home, nav });

export const SUPER_ADMIN = account(
  'super',
  'Maria Lourdes Santos',
  'Super Admin',
  '/admin/accounts',
  SUPER_NAV,
);
export const REGULAR_ADMIN = account(
  'regular',
  'Jose Ramon Dela Cruz',
  'Regular Admin',
  '/admin/accounts',
  REGULAR_NAV,
);
export const SUPPORT_ADMIN = account(
  'support-admin',
  'Angelica Reyes',
  'Support Admin',
  '/admin/accounts',
  SUPPORT_ADMIN_NAV,
);
export const SALES_MANAGER = account('manager', 'Antonio Bautista', 'Sales Manager', '/today', [
  ...SALES,
  'Reports',
]);
export const SALES_REP = account('rep', 'Carmela Villanueva', 'Sales Rep', '/today', SALES);
export const SALES_REP_2 = account('rep2', 'Paolo Aquino', 'Sales Rep', '/today', SALES);
export const SALES_REP_3 = account('rep3', 'Kristine Lim', 'Sales Rep', '/today', SALES);
export const MARKETING = account('marketing', 'Rafael Mendoza', 'Marketing', '/segments', [
  'Contacts',
  'Companies',
  ...MARKETING_NAV,
  'Reports',
]);
const AGENT_NAV = ['My day', 'Tasks', 'Contacts', 'Companies', 'Tickets', 'Reports'];
export const SUPPORT_AGENT = account(
  'agent',
  'Flordeliza Torres',
  'Support Agent',
  '/today',
  AGENT_NAV,
);
export const SUPPORT_AGENT_2 = account(
  'agent2',
  'Ramil Garcia',
  'Support Agent',
  '/today',
  AGENT_NAV,
);
export const SUPPORT_AGENT_3 = account(
  'agent3',
  'Joy Navarro',
  'Support Agent',
  '/today',
  AGENT_NAV,
);
export const VIEWER = account('viewer', 'Marites Castillo', 'Viewer', '/today', [
  ...ADMIN_BASE,
  'Segments',
  'Campaigns',
  ...INSIGHTS,
]);

/** One account per role, in table order. */
export const ONE_PER_ROLE = [
  SUPER_ADMIN,
  REGULAR_ADMIN,
  SUPPORT_ADMIN,
  SALES_MANAGER,
  SALES_REP,
  MARKETING,
  SUPPORT_AGENT,
  VIEWER,
];
export const ALL_ACCOUNTS = [
  SUPER_ADMIN,
  REGULAR_ADMIN,
  SUPPORT_ADMIN,
  SALES_MANAGER,
  SALES_REP,
  SALES_REP_2,
  SALES_REP_3,
  MARKETING,
  SUPPORT_AGENT,
  SUPPORT_AGENT_2,
  SUPPORT_AGENT_3,
  VIEWER,
];

/** Every main-nav entry and its path (src/mods/<m>/<m>.nav.ts); the page heading is the label. */
export const NAV_PATHS: Readonly<Record<string, string>> = {
  'My day': '/today',
  Tasks: '/tasks',
  Contacts: '/contacts',
  Companies: '/companies',
  Pipeline: '/pipeline',
  Forecast: '/forecast',
  Tickets: '/tickets',
  Segments: '/segments',
  Campaigns: '/campaigns',
  Outbox: '/outbox',
  Reports: '/reports',
  Accounts: '/admin/accounts',
  Routing: '/admin/routing',
  Security: '/admin/security',
  Audit: '/admin/audit',
};
