import { siteConfig } from './siteConfig'
import type { ModuleOptions } from '@vite-pwa/nuxt'

const scope = siteConfig.baseURL
const escapedScope = scope.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const pwa: ModuleOptions = {
  registerType: 'autoUpdate',
  devOptions: {
    enabled: true,
    // In dev there are no build artifacts to precache, which makes
    // workbox-build warn that the glob patterns match nothing. This replaces
    // them with a single placeholder file so the dev worker builds cleanly.
    suppressWarnings: true,
    // Let Nuxt handle direct navigation to development deep links. The dev
    // worker's fallback document is the Home page, so it must only handle the
    // exact application root.
    navigateFallbackAllowlist: [new RegExp(`^${escapedScope}$`)],
  },
  scope,
  base: scope,
  manifest: {
    id: scope,
    scope,
    name: siteConfig.name,
    short_name: siteConfig.shortName,
    theme_color: '#2563eb',
    background_color: '#fff',
    icons: [
      {
        src: `${siteConfig.baseURL}pwa-192x192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${siteConfig.baseURL}pwa-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${siteConfig.baseURL}pwa-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: `${siteConfig.baseURL}favicon.svg`,
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  },
  workbox: {
    cacheId: siteConfig.cacheId,
    importScripts: ['sw-images.js'],
    // Use Nuxt's route-neutral SPA shell (200.html) instead of the
    // prerendered Home document, so reloading a deep link (e.g. a slide deck
    // at /presentations/<id>) boots the router instead of landing on Home.
    navigateFallback: `${scope}200`,
    globPatterns: ['**/*.{js,css,html,otf,ttf,woff2,png,svg}'],
    // Social preview art is only fetched by crawlers, so keep it out of the
    // install-time precache.
    globIgnores: ['**/og-image.png'],
    maximumFileSizeToCacheInBytes: 16000000,
    cleanupOutdatedCaches: true,
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/fonts.googleapis.com\/.*/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'google-fonts-cache',
          expiration: {
            maxEntries: 10,
            maxAgeSeconds: 60 * 60 * 24 * 365, // <== 365 days
          },
          cacheableResponse: {
            statuses: [0, 200],
          },
        },
      },
    ],
  },
  registerWebManifestInRouteRules: true,
  writePlugin: true,
}
