/**
 * Detox Global Setup/Teardown
 *
 * Initializes Detox before all tests and cleans up after all tests complete.
 * This file should be imported in your test setup or referenced in jest.config.js.
 *
 * @module e2e/init
 */

const { detox } = require('detox');

/**
 * Initialize Detox device and app before running any tests.
 * This is called once before all test suites.
 */
beforeAll(async () => {
  await detox.init();
}, 300000);

/**
 * Clean up Detox resources after all tests complete.
 * This is called once after all test suites finish.
 */
afterAll(async () => {
  await detox.cleanup();
});
