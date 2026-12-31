/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** 'mock' in development: answer from the contract and module mocks, no server. */
  readonly VITE_API?: string;
}
