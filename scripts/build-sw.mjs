// scripts/build-sw.mjs
// Generates the Workbox service worker after `vite build`.
// Precaches the full application shell; runtime caching for opaque requests;
// navigation fallback to the shell.
//
// build = vite build && node scripts/build-sw.mjs

const { generateSW } = await import('workbox-build');
const { join } = await import('node:path');

const here = process.cwd();
const dist = join(here, 'dist');

// Build version stamp — changes each build to trigger SW update
const buildId = `v${Date.now()}`;

const result = await generateSW({
  swDest: join(dist, 'sw.js'),
  // Precache the full application shell
  globDirectory: dist,
  globPatterns: [
    '**/*.{js,css,html,svg,json}',
  ],
  // Navigation fallback to the shell (SPA routing)
  navigateFallback: '/index.html',
  navigateFallbackDenylist: [
    // Exclude API-like paths and data files
    /^\/api\//,
  ],
  // Runtime caching for opaque requests (cross-origin)
  runtimeCaching: [
    {
      urlPattern: ({ request }) => request.mode === 'navigate',
      handler: 'NetworkFirst',
      options: {
        cacheName: 'shell-cache',
        expiration: {
          maxEntries: 10,
          maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
        },
        networkTimeoutSeconds: 3,
      },
    },
    {
      urlPattern: ({ request }) => request.mode !== 'navigate',
      handler: 'CacheFirst',
      options: {
        cacheName: 'assets-cache',
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
        },
      },
    },
  ],
  // Cache version - bump this on each release build
  cacheId: 'evalbee-clone',
  // Precache manifest budget warning threshold
  maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5 MB
  // Include build version in precache to force SW updates
  additionalManifestEntries: [
    { url: '.build-id', revision: buildId },
  ],
});

console.log(`[build-sw] Cached ${result.count} files (${result.size / 1024 | 0} KB)`);
