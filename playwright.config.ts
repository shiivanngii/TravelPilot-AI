import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
  },
  webServer: [
    {
      command: 'npm --workspace=backend run start',
      port: 3001,
      reuseExistingServer: true,
      timeout: 20000,
    },
    {
      command: 'npm --workspace=frontend run dev',
      port: 5173,
      reuseExistingServer: true,
      timeout: 20000,
    },
  ],
});
