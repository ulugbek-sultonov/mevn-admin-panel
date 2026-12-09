/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend origin without /api; empty when the API is served from the same origin. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
