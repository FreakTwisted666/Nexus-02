/**
 * Jest Configuration for Detox E2E Tests
 */

module.exports = {
  testEnvironment: 'node',
  testRunner: 'jest-circus/runner',
  testTimeout: 120000,
  testMatch: [
    '**/e2e/**/*.e2e.{js,ts}',
  ],
  reporters: [
    'detox/runners/jest/streamlineReporter',
    ['jest-junit', {
      outputDirectory: 'e2e/test-results',
      outputName: 'junit.xml',
    }],
  ],
  verbose: true,
};
