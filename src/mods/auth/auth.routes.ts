import type { RouteRecordRaw } from 'vue-router';

export const authRoutes: RouteRecordRaw[] = [
  {
    path: '/sign-in',
    component: () => import('./pages/SignInPage.vue'),
    meta: { layout: 'auth', stage: 'SIGNED_OUT', title: 'Sign in' },
  },
  {
    path: '/sign-in/new-password',
    component: () => import('./pages/NewPasswordPage.vue'),
    meta: { layout: 'auth', stage: 'PASSWORD_CHANGE', title: 'New password' },
  },
  {
    path: '/sign-in/enrol',
    component: () => import('./pages/EnrolPage.vue'),
    meta: { layout: 'auth', stage: 'TOTP_ENROLMENT', title: 'Set up authenticator' },
  },
  {
    path: '/sign-in/code',
    component: () => import('./pages/CodePage.vue'),
    meta: { layout: 'auth', stage: 'TOTP_CHALLENGE', title: 'Enter code' },
  },
  {
    path: '/account',
    component: () => import('./pages/AccountPage.vue'),
    meta: { layout: 'app', title: 'Account' },
  },
  {
    path: '/no-access',
    component: () => import('./pages/NoAccessPage.vue'),
    meta: { layout: 'app', title: 'No access' },
  },
  {
    path: '/admin/security',
    component: () => import('./pages/SecurityPage.vue'),
    meta: { layout: 'app', perm: 'security:manage', title: 'Security' },
  },
];
