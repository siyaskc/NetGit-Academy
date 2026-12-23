/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DEVICE_ASSET_SOURCE?: 'local' | 'github' | string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
