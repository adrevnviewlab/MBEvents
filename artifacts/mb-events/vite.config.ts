import fs from 'fs';
import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

import runtimeErrorOverlay from '@replit/vite-plugin-runtime-error-modal';

const rawPort = process.env.PORT ?? '5173';
const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const basePath = process.env.BASE_PATH ?? '/';

// Vercel fills this in with the project's live domain, so links and previews
// follow along when mbeventsny.com is pointed here.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'https://www.mbeventsny.com';

export default defineConfig(async ({ isSsrBuild }) => ({
  base: basePath,
  define: { __SITE_URL__: JSON.stringify(siteUrl) },
  plugins: [
    react(),
    tailwindcss(),
    runtimeErrorOverlay(),
    {
      // The older full-size photos and clips stay in the repo but are not published.
      name: 'publish-only-used-media',
      closeBundle() {
        if (isSsrBuild) return;
        const out = path.resolve(import.meta.dirname, 'dist/public');
        const keep: Record<string, string[]> = { media: ['real', 'mood', 'film'], assets: ['mb-events-logo.png'] };
        for (const [dir, names] of Object.entries(keep)) {
          for (const name of fs.readdirSync(path.resolve(import.meta.dirname, 'public', dir))) {
            if (!names.includes(name)) fs.rmSync(path.join(out, dir, name), { recursive: true, force: true });
          }
        }
      },
    },
    ...(process.env.NODE_ENV !== 'production' &&
    process.env.REPL_ID !== undefined
      ? [
          await import('@replit/vite-plugin-cartographer').then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, '..'),
            }),
          ),
          await import('@replit/vite-plugin-dev-banner').then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@assets': path.resolve(
        import.meta.dirname,
        '..',
        '..',
        'attached_assets',
      ),
    },
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, isSsrBuild ? 'dist/server' : 'dist/public'),
    emptyOutDir: true,
    copyPublicDir: !isSsrBuild,
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: Object.fromEntries(
      ['/api', '/admin', '/planner', '/_next'].map((route) => [
        route,
        {
          target: process.env.MB_API_PROXY || 'http://127.0.0.1:8081',
          changeOrigin: false,
          // The Next dev client does not hydrate until /_next/hmr connects.
          ws: true,
        },
      ]),
    ),
    fs: {
      strict: true,
    },
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
}));
