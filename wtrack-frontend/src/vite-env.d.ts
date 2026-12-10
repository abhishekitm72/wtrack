/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Development only (.env.development): pre-filled on the login page. */
  readonly VITE_DEV_LOGIN_USERNAME?: string;
  readonly VITE_DEV_LOGIN_PASSWORD?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
