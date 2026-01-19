/**
 * NEXUS Fleet Management - Convex Backend Vitest Configuration
 *
 * Server-side testing configuration for Convex queries, mutations, and actions.
 * Uses Node environment (NOT jsdom) with Convex context mocking utilities.
 *
 * KEY FEATURES:
 * - Node environment for server-side code
 * - Convex context mocking (auth, database, scheduling)
 * - Schema validation helpers
 * - Isolated test execution
 * - Coverage for queries/, mutations/, actions/
 *
 * USAGE:
 *   npx vitest                          # Run Convex tests in watch mode
 *   npx vitest run                      # Run all tests once
 *   npx vitest run --coverage           # Run with coverage report
 *   npx vitest run gps_logs             # Run specific module tests
 *
 * TEST STRUCTURE:
 *   convex/
 *   ├── cost_tracking/__tests__/costTracking.test.ts
 *   ├── gps_logs/__tests__/validation.test.ts
 *   └── [module]/__tests__/[module].test.ts
 */

import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    // Enable global test utilities
    globals: true,

    // Node environment for server-side Convex functions
    // DO NOT use jsdom - this is backend code only
    environment: 'node',

    // Setup files for Convex test utilities
    setupFiles: ['./__tests__/setup.ts'],

    // Parallel execution for Convex tests
    threads: true,
    maxThreads: 4,
    minThreads: 1,
    isolate: true,

    // Test timeout (Convex tests should be fast)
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
      ],
    },

    // Coverage configuration for Convex backend
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov', 'text-summary'],
      cleanOnRerun: true,

      exclude: [
        'node_modules/',
        '__tests__/',
        '*.test.ts',
        '*.spec.ts',
        '**/types/**',
        '**/dist/**',
        '**/build/**',
        '**/coverage/**',
      ],

      // Coverage thresholds for backend logic
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },

      // Include all Convex source files
      all: true,
      include: [
        // Query functions
        '**/queries/*.ts',
        '**/queries/**/*.ts',

        // Mutation functions
        '**/mutations/*.ts',
        '**/mutations/**/*.ts',

        // Action functions (server-side logic)
        '**/actions/*.ts',
        '**/actions/**/*.ts',

        // Library modules (auth, validation, utilities)
        '**/lib/*.ts',

        // Other backend modules
        '**/*.ts',
      ],
    },

    // Test file patterns for Convex
    include: [
      // Module-specific test directories
      '**/__tests__/**/*.test.ts',
      '**/__tests__/**/*.spec.ts',

      // Co-located test files
      '**/*.test.ts',
      '**/*.spec.ts',
    ],

    // Exclude patterns
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.expo/**',
    ],

    // Reporting configuration
    // Note: Vitest's HTML reporter requires optional dependency `@vitest/ui`.
    reporters: ['default', 'json'],
    outputFile: {
      json: './test-results/results.json',
    },
  },

  // Path aliases for Convex imports
  resolve: {
    alias: {
      // Convex module aliases
      '@': path.resolve(__dirname, './'),
      '@lib': path.resolve(__dirname, './lib'),
      '@queries': path.resolve(__dirname, './queries'),
      '@mutations': path.resolve(__dirname, './mutations'),
      '@actions': path.resolve(__dirname, './actions'),
    },
  },

  // TypeScript configuration
  esbuild: {
    target: 'node18',
  },
});

/**
 * CONVEX TESTING UTILITIES
 *
 * The setup file (__tests__/setup.ts) provides:
 *
 * 1. MOCK CONVEX CONTEXT:
 *    import { mockConvexContext } from '@test-utils/convex';
 *
 *    const mockCtx = mockConvexContext({
 *      auth: { userId: 'test-user', tokenIdentifier: 'test-token' },
 *      database: { '<mock data>': true },
 *    });
 *
 * 2. SCHEMA VALIDATION:
 *    import { validateSchema } from '@test-utils/convex';
 *
 *    const shipment = { '<shipment data>': true };
 *    const isValid = validateSchema('shipments', shipment);
 *
 * 3. TEST DATA FACTORIES:
 *    import { createTestShipment, createTestDriver } from '@test-utils/factories';
 *
 *    const shipment = createTestShipment({ status: 'pending' });
 *
 * CONVEX TEST PATTERNS
 *
 * 1. QUERY TESTS:
 *    describe('shipments:listPending', () => {
 *      it('should return only pending shipments for company', async () => {
 *        const mockCtx = mockConvexContext();
 *        const results = await listPending(mockCtx, { companyId: 'comp_123' });
 *        expect(results).toHaveLength(3);
 *      });
 *    });
 *
 * 2. MUTATION TESTS:
 *    describe('shipments:assignDriver', () => {
 *      it('should assign driver to shipment', async () => {
 *        const mockCtx = mockConvexContext();
 *        await assignDriver(mockCtx, {
 *          shipmentId: 'ship_123',
 *          driverId: 'driver_456',
 *        });
 *        expect(mockCtx.db.insert).toHaveBeenCalled();
 *      });
 *    });
 *
 * 3. ACTION TESTS (with external API calls):
 *    describe('ai:autoDispatch', () => {
 *      it('should call Genkit flow and return recommendations', async () => {
 *        const mockCtx = mockConvexContext();
 *        const result = await autoDispatch(mockCtx, { companyId: 'comp_123' });
 *        expect(result.recommendations).toBeDefined();
 *      });
 *    });
 *
 * 4. AUTHORIZATION TESTS:
 *    describe('requireRole', () => {
 *      it('should throw error for unauthorized user', async () => {
 *        const mockCtx = mockConvexContext({
 *          auth: { userId: 'unauthorized-user' },
 *        });
 *        await expect(requireRole(mockCtx, ['admin'])).rejects.toThrow();
 *      });
 *    });
 *
 * COVERAGE TRACKING
 *
 * - Queries: Data access layer (read operations)
 * - Mutations: Data modification (write operations)
 * - Actions: Server-side business logic + external API calls
 * - Lib: Shared utilities (auth, validation, helpers)
 *
 * Target: 80%+ coverage on all core logistics logic (dispatching, fraud detection)
 */
