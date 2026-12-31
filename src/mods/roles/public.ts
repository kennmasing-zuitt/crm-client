// The only file of the roles module other modules may import (eslint no-restricted-imports).
export { useCan } from './can';
export { DEMO_ACCOUNTS, demoRoleFor } from './demo';
export { homeFor, type HomePath } from './home';
export {
  assignableRoles,
  canActOn,
  ROLE_KEYS,
  roleHasTeam,
  roleKind,
  roleLabel,
  roleOptions,
} from './labels';
