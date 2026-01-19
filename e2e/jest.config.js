/**
 * Jest Configuration for Detox E2E Tests
 *
 * Configures Jest to work with Detox test runner and provides
 * appropriate timeout settings for mobile app testing.
 *
 * @see https://wix.github.io/Detox/docs/introduction/project-setup
 */

module.exports = {
  testEnvironment: 'node',
  testRunner: 'jest-circus/runner',
  testTimeout: 120000,
  reporters: ['detox/runners/jest/streamlineReporter'],
  verbose: true
};
