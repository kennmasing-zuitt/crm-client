import { createApp } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';

import '../styles/index.css';
import './kit.css';
import KitPreview from './KitPreview.vue';

// kit.html: every kit component on one page, with fixture data and no server.
const Blank = { render: () => null };
const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    '/',
    '/today',
    '/contacts',
    '/contacts/:id',
    '/companies',
    '/tickets',
    '/segments',
    '/forecast',
    '/pipeline',
    '/deals/:id',
    '/admin/accounts',
  ].map((path) => ({ path, component: Blank })),
});
const app = createApp(KitPreview).use(router);
void router.push('/contacts').then(() => app.mount('#kit'));
