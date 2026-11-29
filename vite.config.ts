import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // MathLive と式の判定は大きいので、オフラインでも使えるようキャッシュ上限を広げる
      workbox: { maximumFileSizeToCacheInBytes: 6 * 1024 * 1024 },
      manifest: {
        name: '入試トレーニング',
        short_name: '入試',
        lang: 'ja',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#3b5bdb',
        background_color: '#f5f6fa',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
})
