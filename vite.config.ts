import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEVICE_ASSETS_DIR = path.resolve(__dirname, 'apps/web/public/assets/devices');

function deviceAssetsPlugin(): Plugin {
  return {
    name: 'netgit-device-assets',
    configureServer(server) {
      server.middlewares.use('/assets/devices', (req, res, next) => {
        const cleanName = (req.url ?? '').split('?')[0].replace(/^\/+/, '');
        if (!cleanName || cleanName.includes('..') || !cleanName.endsWith('.svg')) {
          return next();
        }
        const target = path.join(DEVICE_ASSETS_DIR, cleanName);
        if (fs.existsSync(target)) {
          res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          fs.createReadStream(target).pipe(res);
          return;
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use('/assets/devices', (req, res, next) => {
        const cleanName = (req.url ?? '').split('?')[0].replace(/^\/+/, '');
        if (!cleanName || cleanName.includes('..') || !cleanName.endsWith('.svg')) {
          return next();
        }
        const distTarget = path.resolve(__dirname, 'dist/assets/devices', cleanName);
        const srcTarget = path.join(DEVICE_ASSETS_DIR, cleanName);
        const target = fs.existsSync(distTarget) ? distTarget : srcTarget;
        if (fs.existsSync(target)) {
          res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
          fs.createReadStream(target).pipe(res);
          return;
        }
        next();
      });
    },
    closeBundle() {
      if (!fs.existsSync(DEVICE_ASSETS_DIR)) return;
      const outDir = path.resolve(__dirname, 'dist/assets/devices');
      fs.mkdirSync(outDir, { recursive: true });
      for (const file of fs.readdirSync(DEVICE_ASSETS_DIR)) {
        if (file.endsWith('.svg') || file.endsWith('.png')) {
          fs.copyFileSync(path.join(DEVICE_ASSETS_DIR, file), path.join(outDir, file));
        }
      }
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), deviceAssetsPlugin()],
  resolve: {
    alias: {
      '@netgit/engine': path.resolve(__dirname, 'packages/engine/src/index.ts'),
      '@netgit/labs': path.resolve(__dirname, 'packages/labs/src/index.ts'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
