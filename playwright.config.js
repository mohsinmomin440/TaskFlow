import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  expect: {
    timeout: 10000,
  },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    headless: true,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'npm --prefix server run dev:memory',
      url: 'http://127.0.0.1:5000/api/v1/health',
      reuseExistingServer: false,
      timeout: 60000,
      env: {
        NODE_ENV: 'development',
        PORT: '5000',
        USE_MEMORY_DB: 'true',
        CLIENT_URL: 'http://127.0.0.1:5173',
        CORS_ORIGINS: 'http://127.0.0.1:5173,http://localhost:5173',
      },
    },
    {
      command: 'npm --prefix client run dev -- --host 127.0.0.1 --port 5173',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
      timeout: 60000,
    },
  ],
});
