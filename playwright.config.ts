import { defineConfig, devices } from '@playwright/test'

// Requer a Supabase local no ar (npx supabase start) e o .env apontando para ela.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 1, // os fluxos compartilham o mesmo banco
  reporter: [['list']],
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:5181', locale: 'pt-BR' },
  webServer: { command: 'npx vite --port 5181 --strictPort', url: 'http://localhost:5181', reuseExistingServer: true },
})
