/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

import { devProxy } from './src/app/devProxy.js';

// Where the dev server forwards the API routes (src/app/devProxy.ts). Override only to point at another local server.
const apiTarget = process.env.CRM_API_PROXY ?? 'http://localhost:4000';

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Same origin in dev, so the session cookie (SameSite=Strict) travels with every API call.
  server: { proxy: devProxy(apiTarget) },
  build: {
    // Top-level await in main.ts (mock mode is installed before the router starts).
    target: 'es2022',
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    maxWorkers: 2,
    // One graphql realm: @graphql-tools must load the same (ESM) graphql the tests import.
    server: { deps: { inline: [/@graphql-tools\//] } },
  },
});
