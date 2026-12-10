import { defineConfig, devices } from '@playwright/test'

// Modo demonstração: NÃO precisa mais da Supabase local nem de .env. O banco é simulado no localStorage
// do navegador (src/dados/banco.ts) e cada contexto de teste começa com os dados de exemplo.
// --bypass-lock: deixa subir mesmo com outro "vite dev" deste projeto aberto em outra porta.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:5181', locale: 'pt-BR', timezoneId: 'America/Recife' },
  webServer: { command: 'npx vite --port 5181 --strictPort --bypass-lock', url: 'http://localhost:5181', reuseExistingServer: true, timeout: 60_000 },
})
