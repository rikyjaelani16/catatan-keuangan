import { defineConfig, devices } from '@playwright/test';

const APP = 'http://localhost:4173';
const SERVER = 'http://localhost:3999';

/**
 * Tes end-to-end: aplikasi (hasil build + vite preview) + server WA (penyedia "memory").
 * Lokal: set CHROME_PATH bila ingin memakai Chrome terpasang, atau `npx playwright install chromium`.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: APP,
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
      },
    },
  ],
  webServer: [
    {
      command: 'node src/index.js',
      cwd: 'server',
      url: `${SERVER}/health`,
      reuseExistingServer: false,
      env: { PORT: '3999', APP_API_KEY: 'e2e-key', WA_PROVIDER: 'memory', TZ: 'Asia/Jakarta', DB_FILE: '/tmp/catatan-keuangan-e2e-db.json' },
    },
    {
      command: 'npx vite build && npx vite preview --port 4173 --strictPort',
      url: APP,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
