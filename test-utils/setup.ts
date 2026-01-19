/**
 * NEXUS Fleet Management - Global Test Utilities Setup
 *
 * Shared test utilities and mocks for all workspaces (convex, ai, apps).
 * This file is loaded by all vitest configurations to provide common testing
 * infrastructure.
 *
 * UTILITIES PROVIDED:
 * - Mock factories for test data
 * - Common test helpers
 * - Environment setup
 * - Global test configuration
 */

import { beforeAll, afterEach, vi } from 'vitest';

/**
 * Global test setup - runs before all test suites
 */
beforeAll(() => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.CI = 'true';

  // Suppress console output in tests (unless debugging)
  if (!process.env.DEBUG_TESTS) {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  }
});

/**
 * Global cleanup - runs after each test
 */
afterEach(() => {
  // Clear all mocks between tests
  vi.clearAllMocks();
});

/**
 * RE-EXPORT VITEST UTILITIES
 *
 * Makes these available globally without explicit imports:
 * - describe, it, test, expect
 * - beforeEach, afterEach, beforeAll, afterAll
 * - vi, mock, spyOn
 */

export * from 'vitest';

/**
 * MOCK DATA FACTORIES
 *
 * These factories create realistic test data for all entities.
 */

/**
 * Generate a test company ID
 */
export function createTestCompanyId(): string {
  return `comp_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Generate a test user ID
 */
export function createTestUserId(): string {
  return `user_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Generate a test driver ID
 */
export function createTestDriverId(): string {
  return `driver_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Generate a test shipment ID
 */
export function createTestShipmentId(): string {
  return `ship_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * CONVEX-SPECIFIC MOCKS
 */

/**
 * Mock Convex context for testing queries, mutations, and actions
 *
 * USAGE:
 *   const mockCtx = mockConvexContext({
 *     auth: { userId: 'test-user', tokenIdentifier: 'test-token' },
 *   });
 */
export function mockConvexContext(overrides = {}) {
  return {
    auth: {
      getUserIdentity: vi.fn().mockResolvedValue({
        subject: 'test-user',
        tokenIdentifier: 'test-token',
      }),
      ...overrides,
    },
    db: {
      query: vi.fn(),
      get: vi.fn(),
      insert: vi.fn(),
      patch: vi.fn(),
      replace: vi.fn(),
      delete: vi.fn(),
    },
    runQuery: vi.fn(),
    runMutation: vi.fn(),
    scheduler: vi.fn(),
    ...overrides,
  };
}

/**
 * GENKIT-SPECIFIC MOCKS
 */

/**
 * Mock Genkit flow context for testing AI flows
 *
 * USAGE:
 *   const mockFlowCtx = mockGenkitContext({
 *     traceId: 'test-trace-123',
 *     userId: 'test-user',
 *   });
 */
export function mockGenkitContext(overrides = {}) {
  return {
    traceId: `trace_${Math.random().toString(36).substring(2, 9)}`,
    userId: 'test-user',
    runQuery: vi.fn(),
    runMutation: vi.fn(),
    ...overrides,
  };
}

/**
 * LLM RESPONSE STUBBING
 */

/**
 * Stub LLM responses to avoid actual API calls in tests
 *
 * USAGE:
 *   stubLLMResponse({
 *     model: 'gemini-2.0-flash',
 *     response: { text: 'Dispatch recommendation' },
 *   });
 */
export function stubLLMResponse(config: {
  model: string;
  response: any;
}) {
  // Implementation depends on Genkit mocking strategy
  // This is a placeholder for the actual stubbing logic
  vi.stubGlobal('GENKIT_STUBBED_RESPONSE', config);
}

/**
 * EXTERNAL API MOCKS
 */

/**
 * Mock external API calls (OpenRouteService, etc.)
 *
 * USAGE:
 *   mockExternalAPI('openroute', {
 *     distance: 5.2,
 *     duration: 12,
 *   });
 */
export function mockExternalAPI(service: string, response: any) {
  vi.stubGlobal(`MOCK_${service.toUpperCase()}`, response);
}

/**
 * TEST HELPERS
 */

/**
 * Wait for async operations to complete
 *
 * USAGE:
 *   await waitFor(() => expect(mockFn).toHaveBeenCalled());
 */
export async function waitFor(
  condition: () => boolean,
  timeout = 5000
): Promise<void> {
  const startTime = Date.now();
  while (!condition()) {
    if (Date.now() - startTime > timeout) {
      throw new Error(`Condition not met within ${timeout}ms`);
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

/**
 * Create a delayed promise for testing timeouts
 *
 * USAGE:
 *   await delay(100); // Wait 100ms
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * ASSERTION HELPERS
 */

/**
 * Assert that an object has required properties
 *
 * USAGE:
 *   assertHasProperties(obj, ['id', 'name', 'status']);
 */
export function assertHasProperties(
  obj: any,
  requiredProps: string[]
): void {
  requiredProps.forEach((prop) => {
    if (!(prop in obj)) {
      throw new Error(`Expected object to have property "${prop}"`);
    }
  });
}

/**
 * Assert that a Convex validation passes
 *
 * USAGE:
 *   assertConvexValidation('shipments', shipmentData);
 */
export function assertConvexValidation(
  schemaType: string,
  data: any
): void {
  // Placeholder for Convex schema validation
  // This would integrate with Convex's v.object() validation
  if (!data || typeof data !== 'object') {
    throw new Error(`Invalid data for schema type "${schemaType}"`);
  }
}

/**
 * ENVIRONMENT HELPERS
 */

/**
 * Set environment variable for test duration
 *
 * USAGE:
 *   setTestEnv('API_KEY', 'test-key');
 *   // Run test...
 *   restoreEnv();
 */
export function setTestEnv(key: string, value: string): void {
  const originalValue = process.env[key];
  process.env[key] = value;

  // Return cleanup function
  return () => {
    if (originalValue === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = originalValue;
    }
  };
}

/**
 * Restore all environment variables
 */
export function restoreEnv(): void {
  // Clear test environment variables
  Object.keys(process.env).forEach((key) => {
    if (key.startsWith('TEST_')) {
      delete process.env[key];
    }
  });
}

/**
 * GEOMETRY HELPERS (for GPS and mapping tests)
 */

/**
 * Calculate distance between two coordinates (Haversine formula)
 *
 * USAGE:
 *   const distance = haversineDistance(
 *     { lat: 14.5995, lng: 120.9842 },
 *     { lat: 14.6095, lng: 120.9942 }
 *   );
 */
export function haversineDistance(
  coord1: { lat: number; lng: number },
  coord2: { lat: number; lng: number }
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(coord2.lat - coord1.lat);
  const dLng = toRad(coord2.lng - coord1.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(coord1.lat)) *
      Math.cos(toRad(coord2.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * EXPORT ALL UTILITIES FOR GLOBAL ACCESS
 */
export default {
  // Mock factories
  createTestCompanyId,
  createTestUserId,
  createTestDriverId,
  createTestShipmentId,

  // Context mocks
  mockConvexContext,
  mockGenkitContext,

  // LLM and API stubs
  stubLLMResponse,
  mockExternalAPI,

  // Test helpers
  waitFor,
  delay,
  setTestEnv,
  restoreEnv,

  // Assertion helpers
  assertHasProperties,
  assertConvexValidation,

  // Geometry helpers
  haversineDistance,
};
