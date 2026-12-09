import { defineConfig, devices } from '@playwright/test';

// Per-run port so parallel sessions never share a preview server. Stored in the environment so
// Playwright workers (which re-read this file in other processes) agree with the main process.
process.env['E2E_PORT'] ??= String(4173 + (process.pid % 1000));
const PORT = Number(process.env['E2E_PORT']);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/FikaChats/`,
    trace: 'off',
  },
  projects: [
    // Phone-first. Both run on Chromium so CI needs only one browser.
    { name: 'pixel', use: { ...devices['Pixel 7'] } },
    {
      name: 'iphone-viewport',
      use: { ...devices['iPhone 14'], browserName: 'chromium', defaultBrowserType: 'chromium' },
    },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/FikaChats/`,
    reuseExistingServer: !process.env['CI'],
    timeout: 60_000,
  },
});
