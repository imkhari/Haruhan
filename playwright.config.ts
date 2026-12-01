import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  webServer: [
    {
      command: `${process.platform === 'win32' ? '' : 'exec '}node --import tsx tests/e2e-server.ts`,
      cwd: fileURLToPath(new URL('./apps/api/', import.meta.url)),
      url: 'http://127.0.0.1:3101/health',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    },
    {
      command:
        'pnpm --filter @haru/content generate && HARU_API_URL=http://127.0.0.1:3101 pnpm --filter @haru/web exec vite --port 4173 --strictPort --host 127.0.0.1 --bypass-lock',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command:
        'pnpm --filter @haru/content generate --e2e-published && pnpm --filter @haru/web exec vite build --mode e2e-published && HARU_API_URL=http://127.0.0.1:3101 pnpm --filter @haru/web exec vite preview --mode e2e-published --port 4174 --strictPort --host 127.0.0.1',
      url: 'http://127.0.0.1:4174',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
})
