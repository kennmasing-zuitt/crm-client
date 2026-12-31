import { createApp } from 'vue';

import '@/styles/index.css';

import App from './App.vue';
import { installMockMode } from './app/mockMode';
import { router } from './app/router';
import { installSessionSignals } from './app/sessionSignals';

// Mock mode (development only) must be in place before the router's first session read.
await installMockMode();
installSessionSignals(router);
createApp(App).use(router).mount('#app');
