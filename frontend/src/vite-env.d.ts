/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the CMS API. Unused until Phase 2. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
