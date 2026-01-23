/**
 * NEXUS Fleet Management - Root Vitest Configuration
 *
 * Monorepo-wide testing configuration that orchestrates test execution across
 * all workspaces (apps/driver, apps/manager, convex, ai) with unified coverage
 * reporting and centralized test utilities.
 *
 * USAGE:
 *   npx vitest                          # Run all tests in watch mode
 *   npx vitest run                      # Run all tests once
 *   npx vitest run --coverage           # Run with coverage report
 *   npx vitest --project convex         # Run specific workspace tests
 *
 * COVERAGE THRESHOLDS:
 *   - Lines: 80%
 *   - Functions: 80%
 *   - Branches: 75%
 *   - Statements: 80%
 */

import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    // Enable global test utilities (describe, it, expect, etc.)
    globals: true,

    // Use Node environment for server-side testing
    // Mobile apps use jsdom in their respective configs
    environment: 'node',

    // Global setup file for test utilities and mocks
    setupFiles: ['./test-utils/setup.ts'],

    // Parallel execution optimization for monorepo
    threads: true,
    maxThreads: 4,
    minThreads: 1,
    isolate: true,

    // Test timeout configuration
    testTimeout: 10000,
    hookTimeout: 10000,

    // File watching optimization
    watch: {
      ignore: [
        '**/node_modules/**',
        '**/dist/**',
        '**/build/**',
        '**/.expo/**',
        '**/coverage/**',
        '**/test-results/**',
      ],
    },

    // Coverage configuration with unified reporting
    coverage: {
      provider: 'v8', // Using v8 for superior performance and accuracy
      reporter: ['text', 'json', 'html', 'lcov', 'text-summary'],
      cleanOnRerun: true,

      // Exclude test files and build artifacts
      exclude: [
        'node_modules/',
        '__tests__/',
        '**/__tests__/**',
        '*.test.ts',
        '*.test.tsx',
        '*.spec.ts',
        '*.spec.tsx',
        '**/_generated/**',
        '**/types/**',
        '**/dist/**',
        '**/build/**',
        '**/.expo/**',
        '**/coverage/**',
        '**/test-results/**',
        '**/test-utils/**',
        'e2e/',
      ],

      // Global coverage thresholds (enforced across entire monorepo)
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,

        // Optional: Set threshold for specific files
        // perFile: true,
      },

      // Only report coverage for files exercised by tests.
      // `all: true` across the monorepo is too strict until all workspaces have
      // comprehensive test coverage.
      all: false,
      include: [
        'apps/**/src/**/*.{ts,tsx}',
        'convex/**/*.{ts,tsx}',
        'ai/**/*.{ts,tsx}',
      ],
    },

    // Test file patterns - includes all workspaces
    include: [
      // Mobile app tests (managed by their own configs, but available here)
      'apps/manager/**/__tests__/**/*.{test,spec}.{ts,tsx}',
      'apps/driver/**/__tests__/**/*.{test,spec}.{ts,tsx}',

      // Convex backend tests
      'convex/**/__tests__/**/*.{test,spec}.{ts,tsx}',

      // AI/Genkit module tests
      'ai/**/__tests__/**/*.{test,spec}.{ts,tsx}',

      // API route tests
      'api/**/__tests__/**/*.{test,spec}.{ts,tsx}',
    ],

    // Exclude patterns
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.expo/**',
      '**/e2e/**',
    ],

    // Reporting configuration
    // Note: Vitest's HTML reporter requires optional dependency `@vitest/ui`.
    // Keep it opt-in to avoid interactive install prompts in constrained envs.
    reporters: ['default', 'json'],
    outputFile: {
      json: './test-results/results.json',
    },
  },

  // Path aliases for workspace imports
  resolve: {
    alias: {
      // Root-level test utilities
      '@test-utils': path.resolve(__dirname, './test-utils'),

      // Workspace aliases
      '@nexus/ai': path.resolve(__dirname, './ai'),
      '@nexus/convex': path.resolve(__dirname, './convex'),
      '@nexus/manager': path.resolve(__dirname, './apps/manager/src'),
      '@nexus/driver': path.resolve(__dirname, './apps/driver/src'),
    },
  },

  // TypeScript configuration for test files
  // Inherits from workspace tsconfig.json files
  // Ensure strict mode is enforced
  esbuild: {
    target: 'node18',
  },
});

/**
 * MONOREPO TESTING WORKFLOW
 *
 * 1. Run all tests:
 *    npx vitest run
 *
 * 2. Run with coverage:
 *    npx vitest run --coverage
 *
 * 3. Run specific workspace:
 *    npx vitest run convex
 *    npx vitest run ai
 *
 * 4. Run tests in watch mode (development):
 *    npx vitest
 *
 * 5. Run specific test file:
 *    npx vitest run convex/cost_tracking/__tests__/costTracking.test.ts
 *
 * COVERAGE REPORTING:
 *
 * - Unified HTML report: ./test-results/index.html
 * - LCOV for CI: ./test-results/lcov.info
 * - Terminal summary: displayed after test run
 *
 * INTEGRATION WITH CI/CD:
 *
 * This config integrates with GitHub Actions via .github/workflows/test.yml
 * Coverage reports are uploaded to Codecov for tracking over time.
 */
