import { createApp } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';

import '../styles/index.css';
import './kit.css';
import KitPreview from './KitPreview.vue';

const Blank = { render: () => null };
const router = createRouter({
  history: createMemoryHistory(),
  routes: ['/', '/pipeline', '/accounts', '/audit', '/account'].map((path) => ({
    path,
    component: Blank,
  })),
});
void router.push('/accounts');
createApp(KitPreview).use(router).mount('#kit');
