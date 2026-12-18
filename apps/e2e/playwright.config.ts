import { defineConfig, devices } from '@playwright/test';

const API_URL = 'http://localhost:3210';
const WEB_URL = 'http://localhost:4210';
const isCi = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'src',
  fullyParallel: true,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  workers: isCi ? 2 : 3,
  reporter: isCi ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Pixel 7'],
    baseURL: WEB_URL,
    locale: 'es-ES',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'catalog', testMatch: '**/*.setup.ts' },
    { name: 'phone', dependencies: ['catalog'] },
  ],
  webServer: [
    {
      command: 'node server/start-api.mjs',
      url: `${API_URL}/api/healthcheck`,
      timeout: 180_000,
      env: { PORT: '3210', BACKEND_URL: API_URL },
    },
    {
      command:
        'pnpm --filter @owned/web build && pnpm --filter @owned/web exec vite preview --port 4210 --strictPort',
      url: WEB_URL,
      timeout: 180_000,
      env: { API_URL },
    },
  ],
});
