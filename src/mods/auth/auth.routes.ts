import type { RouteRecordRaw } from 'vue-router';

export const authRoutes: RouteRecordRaw[] = [
  {
    path: '/sign-in',
    component: () => import('./pages/SignInPage.vue'),
    meta: { layout: 'auth', stage: 'SIGNED_OUT' },
  },
  {
    path: '/sign-in/new-password',
    component: () => import('./pages/NewPasswordPage.vue'),
    meta: { layout: 'auth', stage: 'PASSWORD_CHANGE' },
  },
  {
    path: '/sign-in/enrol',
    component: () => import('./pages/EnrolPage.vue'),
    meta: { layout: 'auth', stage: 'TOTP_ENROLMENT' },
  },
  {
    path: '/sign-in/code',
    component: () => import('./pages/CodePage.vue'),
    meta: { layout: 'auth', stage: 'TOTP_CHALLENGE' },
  },
  { path: '/account', component: () => import('./pages/AccountPage.vue'), meta: { layout: 'app' } },
  {
    path: '/no-access',
    component: () => import('./pages/NoAccessPage.vue'),
    meta: { layout: 'app' },
  },
];
