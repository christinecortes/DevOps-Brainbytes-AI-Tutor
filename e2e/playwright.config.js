const { defineConfig, devices } = require('@playwright/test');

const APP_URL = process.env.APP_URL || 'http://localhost:3000';

module.exports = defineConfig({
  // Only the tests/ subdirectory; the legacy *.test.js files in the root are not picked up
  testDir: './tests',

  timeout: 60 * 1000,
  // Re-run failed tests once in CI to reduce flakiness from timing issues
  retries: process.env.CI ? 1 : 0,
  // Run sequentially: our test suites share browser state via beforeAll
  workers: 1,

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-results.json' }],
  ],

  use: {
    baseURL: APP_URL,
    headless: true,
    viewport: { width: 1280, height: 800 },
    // Capture a screenshot and video only when a test fails
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    // Record a trace on the first retry so failures are diagnosable in CI
    trace: 'on-first-retry',
    actionTimeout: 15 * 1000,
    navigationTimeout: 30 * 1000,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
