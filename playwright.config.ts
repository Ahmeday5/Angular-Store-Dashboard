import { defineConfig, devices } from '@playwright/test';

const PORT = 4300;

/** The tests run against the production build, so run `npm run build` first. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 3,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    // Requests made by the worker cannot be mocked. Its own tests turn it on.
    serviceWorkers: 'block',
    // Windows always has Edge, so nothing needs downloading there.
    ...(process.platform === 'win32' && { channel: 'msedge' }),
  },
  webServer: {
    command: 'node e2e/support/server.mjs',
    env: { PORT: String(PORT) },
    port: PORT,
    reuseExistingServer: !process.env['CI'],
  },
});
