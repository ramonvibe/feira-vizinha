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
        theme_color: '#b04a17',
        background_color: '#f6f5f2',
        display: 'standalone',
        start_url: '/',
        icons: [{ src: 'icone.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      // fotos e API ficam fora do cache do service worker (dados mudam a toda hora)
      workbox: { navigateFallback: '/index.html', globPatterns: ['**/*.{js,css,html,svg,woff2,webp}'] },
    }),
  ],
  server: { allowedHosts: ['.trycloudflare.com'] },
  test: { include: ['tests/**/*.test.ts', 'src/**/*.test.ts'], exclude: ['**/node_modules/**', ...(process.env.COM_SUPABASE ? [] : ['tests/supabase/**'])], testTimeout: 15000 }, // tests/supabase só com a Supabase local: COM_SUPABASE=1 npx vitest run tests/supabase
})
