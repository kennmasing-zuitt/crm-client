// Mock mode only (imported by <m>.mocks.ts files and their fixtures, never by app code): the
// twelve demo accounts as ONE set of ids and names (DECISIONS 20). Every module's mock owners,
// assignees and agents come from here, and the ids equal the mock session's `me.id`
// (`mock-<email>`), so owner selects show a name and "Mine" matches in every module.
const NAMES = {
  super: ['Maria Lourdes', 'Santos'],
  regular: ['Jose Miguel', 'Reyes'],
  'support-admin': ['Ana Patricia', 'Cruz'],
  manager: ['Ramon', 'Bautista'],
  rep: ['Carmela', 'Villanueva'],
  rep2: ['Paolo', 'Ramos'],
  rep3: ['Kristine', 'Mendoza'],
  marketing: ['Joanna', 'Villareal'],
  agent: ['Flordeliza', 'Torres'],
  agent2: ['Mark Anthony', 'Garcia'],
  agent3: ['Rhea', 'Navarro'],
  viewer: ['Eduardo', 'Panganiban'],
} as const satisfies Record<string, readonly [string, string]>;

export type MockLocal = keyof typeof NAMES;
export const MOCK_LOCALS = Object.keys(NAMES) as MockLocal[];

/** The mock id of a demo account: the same string the mock session uses for `me.id`. */
export const mockUserId = (local: MockLocal): string => `mock-${local}@crm.local`;

export function mockPersonName(local: MockLocal) {
  const [given, family] = NAMES[local];
  return { given, middle: null, family, suffix: null, display: `${given} ${family}` };
}

/** `{ id, name }` as owner and assignee fields carry them (UserRef). */
export const mockPerson = (local: MockLocal) => ({
  id: mockUserId(local),
  name: mockPersonName(local).display,
});
