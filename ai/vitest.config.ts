/**
 * NEXUS Fleet Management - AI Module Vitest Configuration
 *
 * Testing configuration for Genkit AI flows, tools, and prompts.
 * Uses Node environment with mock tools and LLM response stubbing.
 *
 * KEY FEATURES:
 * - Node environment for server-side AI workflows
 * - Genkit flow testing support
 * - Mock tools and context
 * - LLM response stubbing (no actual API calls)
 * - Coverage for flows/, tools/, prompts/
 * - OpenTelemetry tracing validation
 *
 * USAGE:
 *   npx vitest                          # Run AI tests in watch mode
 *   npx vitest run                      # Run all tests once
 *   npx vitest run --coverage           # Run with coverage report
 *   npx vitest run flows                # Run specific flow tests
 *
 * TEST STRUCTURE:
 *   ai/
 *   ├── flows/__tests__/autoDispatch.test.ts
 *   ├── tools/__tests__/externalApiTools.test.ts
 *   └── rag/__tests__/trafficPatterns.test.ts
 */

import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    // Enable global test utilities
    globals: true,

    // Node environment for server-side AI flows
    environment: 'node',

    // Setup files for AI test utilities
    setupFiles: ['./__tests__/setup.ts'],

    // Parallel execution for AI tests
    threads: true,
    maxThreads: 4,
    minThreads: 1,
    isolate: true,

    // Test timeout (AI flows may take longer)
    testTimeout: 15000,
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

    // Coverage configuration for AI module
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

        // Exclude example scripts
        'scripts/',
        '**/*.examples.ts',

        // Exclude verification scripts
        '**/verify*.ts',
      ],

      // Coverage thresholds for AI flows
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },

      // Include all AI source files
      all: true,
      include: [
        // Genkit flows
        'flows/**/*.ts',
        'flows/*.ts',

        // AI tools (Convex bridge, external APIs)
        'tools/**/*.ts',
        'tools/*.ts',

        // RAG (Retrieval Augmented Generation)
        'rag/**/*.ts',
        'rag/*.ts',

        // OpenTelemetry instrumentation
        'otel/**/*.ts',
        'otel/*.ts',

        // Monitoring and cost tracking
        'monitoring/**/*.ts',
        'monitoring/*.ts',

        // Utility libraries
        'lib/**/*.ts',
        'lib/*.ts',
      ],
    },

    // Test file patterns for AI module
    include: [
      // Module-specific test directories
      'flows/**/__tests__/**/*.test.ts',
      'tools/**/__tests__/**/*.test.ts',
      'rag/**/__tests__/**/*.test.ts',
      'otel/**/__tests__/**/*.test.ts',
      'monitoring/**/__tests__/**/*.test.ts',
      'lib/**/__tests__/**/*.test.ts',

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
      'scripts/',
    ],

    // Reporting configuration
    // Note: Vitest's HTML reporter requires optional dependency `@vitest/ui`.
    reporters: ['default', 'json'],
    outputFile: {
      json: './test-results/results.json',
    },
  },

  // Path aliases for AI module imports
  resolve: {
    alias: {
      // AI module aliases
      '@': path.resolve(__dirname, './'),
      '@flows': path.resolve(__dirname, './flows'),
      '@tools': path.resolve(__dirname, './tools'),
      '@prompts': path.resolve(__dirname, './prompts'),
      '@rag': path.resolve(__dirname, './rag'),
      '@otel': path.resolve(__dirname, './otel'),
      '@monitoring': path.resolve(__dirname, './monitoring'),
      '@lib': path.resolve(__dirname, './lib'),
    },
  },

  // TypeScript configuration
  esbuild: {
    target: 'node18',
  },
});

/**
 * AI TESTING UTILITIES
 *
 * The setup file (__tests__/setup.ts) provides:
 *
 * 1. MOCK GENKIT CONTEXT:
 *    import { mockGenkitContext } from '@test-utils/genkit';
 *
 *    const mockFlowCtx = mockGenkitContext({
 *      traceId: 'test-trace-123',
 *      userId: 'test-user',
 *    });
 *
 * 2. LLM RESPONSE STUBBING:
 *    import { stubLLMResponse } from '@test-utils/llm';
 *
 *    stubLLMResponse({
 *      model: 'gemini-2.0-flash',
 *      response: { text: 'Dispatch recommendation' },
 *    });
 *
 * 3. MOCK TOOLS:
 *    import { mockConvexTool } from '@test-utils/tools';
 *
 *    mockConvexTool('getActiveDrivers', {
 *      data: ['<driver data>'],
 *    });
 *
 * 4. OPENTELEMETRY VALIDATION:
 *    import { verifyTrace } from '@test-utils/otel';
 *
 *    verifyTrace(flowCtx.traceId, {
 *      spans: ['LLM call', 'Convex query', 'Tool execution'],
 *    });
 *
 * GENKIT FLOW TEST PATTERNS
 *
 * 1. AUTO-DISPATCH FLOW:
 *    describe('autoDispatchFlow', () => {
 *      it('should recommend drivers for pending shipments', async () => {
 *        const mockCtx = mockGenkitContext();
 *        mockConvexTool('getUnassignedShipments', {
 *          data: ['<shipments>'],
 *        });
 *        mockConvexTool('getActiveDrivers', {
 *          data: ['<drivers>'],
 *        });
 *
 *        const result = await autoDispatchFlow(
 *          { companyId: 'comp_123', timeWindow: '2 hours' },
 *          mockCtx
 *        );
 *
 *        expect(result.recommendations).toHaveLength(3);
 *        expect(result.recommendations[0].confidence).toBeGreaterThan(0.7);
 *      });
 *    });
 *
 * 2. FRAUD DETECTION FLOW:
 *    describe('fraudDetectionFlow', () => {
 *      it('should detect teleportation fraud', async () => {
 *        const mockCtx = mockGenkitContext();
 *        mockConvexTool('getGPSLogs', {
 *          data: ['<gps logs with anomaly>'],
 *        });
 *
 *        const result = await fraudDetectionFlow(
 *          { driverId: 'driver_123', timeRange: '1 hour' },
 *          mockCtx
 *        );
 *
 *        expect(result.isFraudulent).toBe(true);
 *        expect(result.fraudType).toBe('teleportation');
 *      });
 *    });
 *
 * 3. MANAGER ASSISTANT FLOW:
 *    describe('managerAssistantFlow', () => {
 *      it('should answer natural language queries', async () => {
 *        const mockCtx = mockGenkitContext();
 *        stubLLMResponse({
 *          text: 'You have 5 active routes today',
 *        });
 *
 *        const result = await managerAssistantFlow(
 *          { query: 'How many routes are active?' },
 *          mockCtx
 *        );
 *
 *        expect(result.response).toContain('5 active routes');
 *      });
 *    });
 *
 * TOOL TEST PATTERNS
 *
 * 1. CONVEX BRIDGE TOOLS:
 *    describe('getActiveDrivers', () => {
 *      it('should query Convex for active drivers', async () => {
 *        const mockContext = {
 *          runQuery: vi.fn().mockResolvedValue(['<drivers>']),
 *        };
 *
 *        const result = await getActiveDrivers(
 *          { companyId: 'comp_123' },
 *          mockContext
 *        );
 *
 *        expect(mockContext.runQuery).toHaveBeenCalledWith(
 *          'drivers:listActive',
 *          { companyId: 'comp_123' }
 *        );
 *      });
 *    });
 *
 * 2. EXTERNAL API TOOLS:
 *    describe('calculateRouteDistance', () => {
 *      it('should call OpenRouteService API', async () => {
 *        mockExternalAPI('openroute', {
 *          distance: 5.2,
 *          duration: 12,
 *        });
 *
 *        const result = await calculateRouteDistance({
 *          origin: { lat: 14.5995, lng: 120.9842 },
 *          destination: { lat: 14.6095, lng: 120.9942 },
 *        });
 *
 *        expect(result.distance).toBe(5.2);
 *      });
 *    });
 *
 * COVERAGE TRACKING
 *
 * - flows/: AI business logic (auto-dispatch, fraud detection, assistant)
 * - tools/: LLM-callable functions (Convex access, external APIs)
 * - rag/: Vector search and knowledge retrieval
 * - otel/: OpenTelemetry instrumentation
 * - monitoring/: Cost tracking and performance metrics
 *
 * Target: 80%+ coverage on all core AI flows
 *
 * IMPORTANT: All tests must use stubbed LLM responses.
 * Do NOT make actual API calls to Gemini or other models in tests.
 */
