import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { version } from './package.json'

// Google Fonts are cached so the app still renders properly offline.
const googleFonts = [
  {
    urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
    handler: 'StaleWhileRevalidate' as const,
    options: { cacheName: 'google-fonts-stylesheets' },
  },
  {
    urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
    handler: 'CacheFirst' as const,
    options: {
      cacheName: 'google-fonts-webfonts',
      expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
      cacheableResponse: { statuses: [0, 200] },
    },
  },
]

// https://vite.dev/config/
export default defineConfig({
  // Shown in Settings under "Check for updates"
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // src/utils/updates.ts does it, so a reload never interrupts you
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon-48.png', 'privacy.html'],
      workbox: {
        // New versions take over by themselves (not automatic with injectRegister off)
        skipWaiting: true,
        clientsClaim: true,
        navigateFallbackDenylist: [/^\/privacy\.html$/, /^\/\.well-known\//],
        runtimeCaching: googleFonts,
      },
      manifest: {
        id: '/',
        name: 'KinKeep',
        short_name: 'KinKeep',
        description: 'Stay in touch with the people who matter: follow-ups, important dates and notes, all private on your device.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        categories: ['productivity', 'lifestyle', 'social'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ]
      }
    })
  ],
})
