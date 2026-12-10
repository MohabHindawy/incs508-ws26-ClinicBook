import { defineConfig, devices } from '@playwright/test'

// Click-through tests in a real browser. On Windows they use the installed Microsoft Edge,
// so no browser download is needed. Elsewhere run "npx playwright install chromium" once.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5199',
    ...devices['Desktop Chrome'],
    viewport: { width: 1366, height: 768 },
    channel: process.platform === 'win32' ? 'msedge' : undefined,
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --port 5199 --strictPort --bypass-lock',
    url: 'http://localhost:5199',
    reuseExistingServer: false,
  },
})
