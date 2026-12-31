/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

// Where the dev server forwards /graphql. Override only to point at another local server.
const apiTarget = process.env.CRM_API_PROXY ?? 'http://localhost:4000';

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Same origin in dev, so the session cookie (SameSite=Strict) travels with /graphql.
  server: {
    proxy: {
      '/graphql': { target: apiTarget, changeOrigin: false },
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
