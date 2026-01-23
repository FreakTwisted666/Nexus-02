/**
 * NEXUS - Playwright E2E Test Configuration
 *
 * Playwright configuration for web-based E2E testing of the NEXUS
 * fleet management platform. Tests run against the Expo web build.
 *
 * @module tests/e2e/config
 */

import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright Configuration
 *
 * Base URL: http://localhost:8081 (Expo web dev server default)
 * Test directory: tests/e2e
 * Artifacts: test-results/, playwright-report/, playwright/.auth/
 *
 * Features:
 * - Fully parallel test execution
 * - Automatic retries in CI
 * - HTML, JSON, and JUnit reporters
 * - Trace on first retry for debugging
 * - Screenshots on failure
 * - Video on failure
 * - Mobile device emulation
 */
export default defineConfig({
  // Test directory
  testDir: './tests/e2e',

  // Fully parallel test execution
  fullyParallel: true,

  // Fail on test.only in CI
  forbidOnly: !!process.env.CI,

  // Retry configuration
  retries: process.env.CI ? 2 : 0,

  // Worker configuration
  workers: process.env.CI ? 1 : undefined,

  // Reporter configuration
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'playwright-results.json' }],
    ['junit', { outputFile: 'playwright-results.xml' }],
    ['list'],
  ],

  // Global settings
  use: {
    // Base URL for tests (Expo web dev server)
    baseURL: process.env.BASE_URL || 'http://localhost:8081',

    // Collect trace when retrying the test for the first time
    trace: 'on-first-retry',

    // Screenshot on failure
    screenshot: 'only-on-failure',

    // Video on failure
    video: 'retain-on-failure',

    // Action timeout
    actionTimeout: 10000,

    // Navigation timeout
    navigationTimeout: 30000,

    // Test timeout
    testTimeout: 60000,
  },

  // Test projects
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    // Mobile device emulation
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },

    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    },
  ],

  // Web server configuration
  webServer: {
    // Command to start the Expo web server
    command: 'cd apps/nexus && npm run web',
    // URL to wait for
    url: 'http://localhost:8081',
    // Reuse existing server if already running
    reuseExistingServer: !process.env.CI,
    // Timeout for server startup
    timeout: 120000,
    // stdout/stderr handling
    stdout: 'pipe',
    stderr: 'pipe',
  },

  // Output directories
  outputDir: 'test-results',

  // Global setup and teardown
  // globalSetup: require.resolve('./tests/e2e/global-setup'),
  // globalTeardown: require.resolve('./tests/e2e/global-teardown'),
});
