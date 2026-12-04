/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone.svg'],
      manifest: {
        name: 'Feira Vizinha',
        short_name: 'Feira Vizinha',
        description: 'Compre de quem faz, perto de você.',
        lang: 'pt-BR',
        theme_color: '#1F3A5F',
        background_color: '#F7F1E6',
        display: 'standalone',
        start_url: '/',
        icons: [{ src: 'icone.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      // fotos e API ficam fora do cache do service worker (dados mudam a toda hora)
      workbox: { navigateFallback: '/index.html', globPatterns: ['**/*.{js,css,html,svg,woff2}'] },
    }),
  ],
  // túnel: o celular só enxerga este servidor, então ele repassa as chamadas da API para a Supabase local
  server: {
    allowedHosts: ['.trycloudflare.com'],
    proxy: Object.fromEntries(['/auth', '/rest', '/storage', '/realtime'].map((p) => [p, { target: 'http://127.0.0.1:54321', ws: p === '/realtime' }])),
  },
  test: { include: ['tests/**/*.test.ts', 'src/**/*.test.ts'], testTimeout: 15000 },
})
