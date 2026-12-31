import type { PermissionKey } from '../authz/permissions';
import type { SessionStage } from '@/generated/gql/graphql';

declare module 'vue-router' {
  interface RouteMeta {
    /** Open without a session. */
    public?: boolean;
    /** A sign-in step: reachable only while the session is at exactly this stage. */
    stage?: Exclude<SessionStage, 'FULL'> | 'SIGNED_OUT';
    /** Permission key the user must hold. Checked on every matched record. */
    perm?: PermissionKey;
    /** Outer frame: 'auth' = sign-in panel, 'app' = shell with nav. */
    layout?: 'auth' | 'app';
    /** "/" itself: always redirected to the role's first page. */
    home?: boolean;
    /** A role home page: open only to the roles whose home it is. */
    ownHome?: boolean;
  }
}
