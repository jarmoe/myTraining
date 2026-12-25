import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative, so the app works both at a domain root and in a folder such as /myTraining/.
  base: './',
  plugins: [
    react(),
    VitePWA({
      // "prompt" never reloads the app in the middle of a workout or a half-filled form.
      registerType: 'prompt',
      injectRegister: false,
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg}'] },
      manifest: {
        name: 'Trening', short_name: 'Trening', lang: 'nb', display: 'standalone', orientation: 'portrait',
        description: 'Rutiner, øvelser, logg og statistikk for trening hjemme og på sykkel.',
        start_url: './', scope: './', theme_color: '#ffd21f', background_color: '#ffd21f',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'], setupFiles: ['tests/setup.ts'] },
})
