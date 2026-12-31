import type { PermissionKey } from '../authz/table';
import type { SessionStage } from '@/generated/gql/graphql';

declare module 'vue-router' {
  interface RouteMeta {
    /** Page name for the window title ("Contacts · CRM"). Never the record's name. */
    title?: string;
    /** Open without a session. */
    public?: boolean;
    /** A sign-in step: reachable only while the session is at exactly this stage. */
    stage?: Exclude<SessionStage, 'FULL'> | 'SIGNED_OUT';
    /** Permission key the user must hold. Checked on every matched record. */
    perm?: PermissionKey;
    /** Outer frame: 'auth' = the sign-in panel, 'app' = the shell with nav and top bar. */
    layout?: 'auth' | 'app';
    /** "/" itself: always redirected to the role's home. */
    home?: boolean;
  }
}
