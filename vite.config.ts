import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Calendario Belluzzi da Vinci',
        short_name: 'Belluzzi',
        description: 'Circolari e impegni scolastici',
        lang: 'it',
        theme_color: '#14467a',
        background_color: '#f4f6f9',
        display: 'standalone',
        icons: [
          { src: 'icona-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icona-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icona-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,png}'],
        globIgnores: ['ocr/**'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // I file dell'OCR sono grandi: si salvano al primo utilizzo
        runtimeCaching: [{
          urlPattern: ({ url }) => url.pathname.startsWith('/ocr/'),
          handler: 'CacheFirst',
          options: { cacheName: 'ocr' },
        }],
      },
    }),
  ],
})
