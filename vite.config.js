import { defineConfig } from 'vite';

// Vite build config for the EvalBee Clone shell.
// The service worker is generated after the build once P0.6 lands
// (scripts/build-sw.mjs is a no-op stub until then).
export default defineConfig({
  root: '.',
  server: {
    open: true,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    outDir: 'dist',
  },
});
