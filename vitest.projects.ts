/**
 * Advanced Vitest Project Configuration for Parallel Test Execution
 *
 * This configuration enables splitting tests into separate projects that can
 * run in parallel for optimal performance.
 *
 * USAGE:
 *   npx vitest run --config vitest.projects.ts
 *
 * Or update package.json scripts to use this configuration:
 *   "test:split": "vitest run --config vitest.projects.ts"
 */

import path from 'path';

const convexValuesStub = path.resolve(__dirname, './test-utils/convexValuesStub.ts');

export default [
  // ============================================================================
  // Unit Tests - Fast, Can Run in Parallel (maxThreads: 4)
  // ============================================================================
  {
    test: {
      name: 'unit',
      include: [
        'apps/manager/src/**/__tests__/unit/**/*.{test,spec}.{ts,tsx}',
        'apps/driver/src/**/__tests__/unit/**/*.{test,spec}.{ts,tsx}',
      ],
      // Maximum parallelization for unit tests
      maxThreads: 4,
      minThreads: 2,
      isolate: true,
      testTimeout: 5000, // Unit tests should be fast
      coverage: {
        provider: 'v8',
        include: ['**/src/**/*.{ts,tsx}'],
        exclude: ['**/__tests__/**', '**/node_modules/**'],
      },
    },
  },

  // ============================================================================
  // Convex Backend Tests - Node Environment
  // ============================================================================
  {
    test: {
      name: 'convex',
      environment: 'node',
      globals: true,
      setupFiles: ['./convex/__tests__/setup.ts'],
      include: ['convex/**/__tests__/**/*.{test,spec}.ts'],
      maxThreads: 4,
      minThreads: 1,
      isolate: true,
      testTimeout: 10000,
      coverage: {
        provider: 'v8',
        // Coverage is scoped to the backend surface exercised by Convex tests.
        // Exclude test helpers and generated stubs from coverage thresholds.
        include: ['convex/**/*.{ts,tsx}'],
        exclude: ['**/__tests__/**', '**/_generated/**', '**/node_modules/**'],
      },
    },
    resolve: {
      alias: {
        // Convex package isn't installed at the monorepo root (it's an app workspace dependency).
        // Map validator imports to a local stub so backend tests can run.
        'convex/values': convexValuesStub,
        'convex-values': convexValuesStub,
      },
    },
  },

  // ============================================================================
  // AI/Genkit Module Tests - Node Environment
  // ============================================================================
  {
    test: {
      name: 'ai',
      environment: 'node',
      setupFiles: ['./ai/__tests__/setup.ts'],
      include: ['ai/**/__tests__/**/*.{test,spec}.{ts,tsx}'],
      maxThreads: 4,
      minThreads: 1,
      isolate: true,
      testTimeout: 15000,
      coverage: {
        provider: 'v8',
        include: ['ai/**/*.{ts,tsx}'],
        exclude: ['**/__tests__/**', '**/node_modules/**'],
      },
    },
    resolve: {
      alias: {
        // Root node_modules does not include axios; stub for AI tests.
        axios: path.resolve(__dirname, './test-utils/axiosStub.ts'),
      },
    },
  },

  // ============================================================================
  // Screen/Component Tests - Medium Speed, Parallelizable
  // ============================================================================
  {
    test: {
      name: 'components',
      include: [
        'apps/manager/src/screens/**/__tests__/**/*.{test,spec}.{ts,tsx}',
        'apps/driver/src/screens/**/__tests__/**/*.{test,spec}.{ts,tsx}',
        'apps/manager/src/components/**/__tests__/**/*.{test,spec}.{ts,tsx}',
        'apps/driver/src/components/**/__tests__/**/*.{test,spec}.{ts,tsx}',
      ],
      // Moderate parallelization for component tests
      maxThreads: 2,
      minThreads: 1,
      isolate: true,
      testTimeout: 10000,
      setupFiles: ['./apps/manager/src/__tests__/setup.ts', './apps/driver/src/__tests__/setup.ts'],
      environment: 'jsdom',
    },
  },

  // ============================================================================
  // Integration Tests - Sequential (maxThreads: 1)
  // ============================================================================
  {
    test: {
      name: 'integration',
      include: [
        'apps/manager/src/**/__tests__/integration/**/*.{test,spec}.{ts,tsx}',
        'apps/driver/src/**/__tests__/integration/**/*.{test,spec}.{ts,tsx}',
      ],
      // Sequential execution to avoid state conflicts
      maxThreads: 1,
      minThreads: 1,
      isolate: true,
      testTimeout: 15000,
      setupFiles: ['./apps/manager/src/__tests__/setup.ts', './apps/driver/src/__tests__/setup.ts'],
      environment: 'jsdom',
    },
  },

  // ============================================================================
  // Edge Cases Tests - Sequential (maxThreads: 1)
  // ============================================================================
  {
    test: {
      name: 'edge-cases',
      include: [
        'apps/manager/src/**/__tests__/edge-cases/**/*.{test,spec}.{ts,tsx}',
        'apps/driver/src/**/__tests__/edge-cases/**/*.{test,spec}.{ts,tsx}',
      ],
      // Sequential to ensure clean state for edge case testing
      maxThreads: 1,
      minThreads: 1,
      isolate: true,
      testTimeout: 10000,
      setupFiles: ['./apps/manager/src/__tests__/setup.ts', './apps/driver/src/__tests__/setup.ts'],
      environment: 'jsdom',
    },
  },

  // ============================================================================
  // Regression Tests - Sequential (maxThreads: 1)
  // ============================================================================
  {
    test: {
      name: 'regression',
      include: [
        'apps/manager/__tests__/regression/**/*.{test,spec}.{ts,tsx}',
        'apps/driver/__tests__/regression/**/*.{test,spec}.{ts,tsx}',
      ],
      // Sequential to maintain test order and state
      maxThreads: 1,
      minThreads: 1,
      isolate: true,
      testTimeout: 20000,
      setupFiles: ['./apps/manager/src/__tests__/setup.ts', './apps/driver/src/__tests__/setup.ts'],
      environment: 'jsdom',
    },
  },

  // ============================================================================
  // E2E Tests - Sequential, Slower (maxThreads: 1)
  // ============================================================================
  {
    test: {
      name: 'e2e',
      include: [
        'apps/manager/e2e/**/*.test.{ts,tsx}',
        'apps/driver/e2e/**/*.test.{ts,tsx}',
      ],
      // Sequential execution for E2E tests
      maxThreads: 1,
      minThreads: 1,
      isolate: true,
      testTimeout: 30000, // E2E tests can take longer
      setupFiles: ['./apps/manager/src/__tests__/setup.ts', './apps/driver/src/__tests__/setup.ts'],
      environment: 'jsdom',
    },
  },

  // ============================================================================
  // API Route Tests - Node Environment
  // ============================================================================
  {
    test: {
      name: 'api',
      environment: 'node',
      include: ['api/**/__tests__/**/*.{test,spec}.{ts,tsx}'],
      maxThreads: 4,
      minThreads: 1,
      isolate: true,
      testTimeout: 10000,
    },
  },
];

// ============================================================================
// Usage Examples
// ============================================================================

/**
 * Run all test suites in parallel (each suite runs according to its config):
 *   npx vitest run --config vitest.projects.ts
 *
 * Run only unit tests (fastest):
 *   npx vitest run --config vitest.projects.ts --project unit
 *
 * Run only component tests:
 *   npx vitest run --config vitest.projects.ts --project components
 *
 * Run only integration tests:
 *   npx vitest run --config vitest.projects.ts --project integration
 *
 * Watch mode with project splitting:
 *   npx vitest --config vitest.projects.ts
 *
 * Coverage with project splitting:
 *   npx vitest run --config vitest.projects.ts --coverage
 */
