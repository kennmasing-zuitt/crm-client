import { createApp } from 'vue';

import '@/styles/index.css';

import App from './App.vue';
import { router } from './app/router';
import { installSessionSignals } from './app/sessionSignals';

installSessionSignals(router);
createApp(App).use(router).mount('#app');
