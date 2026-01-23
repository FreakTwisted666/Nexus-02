/**
 * NEXUS Fleet Management - AI Module Test Setup
 *
 * Setup file for Genkit AI flows, tools, and prompts tests.
 * Provides mocks and utilities for testing AI workflows with LLM stubbing.
 *
 * USAGE:
 *   This file is automatically loaded by vitest.config.ts before all tests.
 */

import { beforeAll, afterEach, vi } from 'vitest';
import { delay, haversineDistance } from '../lib/utils';

const googleGenaiMockState = vi.hoisted(() => ({
  response: { text: 'stubbed response' } as unknown,
}));

vi.mock('@genkit-ai/google-genai', () => ({
  googleAI: vi.fn(() => ({})),
  googleai: vi.fn(() => ({})),
  gemini15: vi.fn().mockImplementation(async () => ({
    response: googleGenaiMockState.response,
  })),
}));

// Extend globalThis for test mocks
declare global {
  var MOCK_AI_COST: unknown;
  var MOCK_TRACE_: Record<string, unknown>;
}

/**
 * GENKIT CONTEXT MOCKING
 *
 * Provides realistic mock Genkit flow context for testing AI flows.
 */

/**
 * Mock Genkit flow context for testing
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
  // Store stubbed response globally for tests to access
  vi.stubGlobal('GENKIT_STUBBED_RESPONSE', config);

  googleGenaiMockState.response = config.response as unknown;
}

/**
 * Clear stubbed LLM responses
 */
export function clearLLMStubs(): void {
  vi.unstubAllGlobals();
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
 * Clear external API mocks
 */
export function clearExternalAPIMocks(): void {
  const keys = Object.keys(globalThis).filter(key => key.startsWith('MOCK_'));
  keys.forEach(key => delete (globalThis as Record<string, unknown>)[key]);
}

/**
 * MOCK CONVEX TOOLS
 *
 * Mock Genkit tools that access Convex data
 */

/**
 * Mock Convex tool for testing
 *
 * USAGE:
 *   mockConvexTool('getActiveDrivers', {
 *     data: [{ driverId: 'driver_1' }],
 *   });
 */
export function mockConvexTool(toolName: string, data: any) {
  vi.stubGlobal(`MOCK_TOOL_${toolName.toUpperCase()}`, data);
}

/**
 * Clear Convex tool mocks
 */
export function clearConvexToolMocks(): void {
  const keys = Object.keys(globalThis).filter(key => key.startsWith('MOCK_TOOL_'));
  keys.forEach(key => delete (globalThis as Record<string, unknown>)[key]);
}

/**
 * OPENTELEMETRY MOCKS
 */

/**
 * Mock OpenTelemetry tracing for testing
 *
 * USAGE:
 *   mockTrace('test-trace-123', {
 *     spans: ['LLM call', 'Convex query', 'Tool execution'],
 *   });
 */
export function mockTrace(traceId: string, config: {
  spans: Array<{ name: string; startTime: number; endTime: number }>;
}) {
  vi.stubGlobal(`MOCK_TRACE_${traceId}`, config);
}

/**
 * Verify that a trace was created with expected spans
 *
 * USAGE:
 *   verifyTrace('test-trace-123', {
 *     expectedSpans: ['LLM call', 'Convex query'],
 *   });
 */
export function verifyTrace(traceId: string, config: {
  expectedSpans: string[];
}): boolean {
  const trace = (globalThis as Record<string, unknown>)[`MOCK_TRACE_${traceId}`];
  if (!trace) {
    throw new Error(`Trace ${traceId} not found`);
  }

  const actualSpanNames = (trace as { spans: Array<{ name: string }> }).spans.map((s: any) => s.name);
  const missingSpans = config.expectedSpans.filter(
    (span: string) => !actualSpanNames.includes(span)
  );

  if (missingSpans.length > 0) {
    throw new Error(`Missing expected spans: ${missingSpans.join(', ')}`);
  }

  return true;
}

/**
 * TEST DATA FACTORIES
 */

/**
 * Create a test company ID
 */
export function createTestCompanyId(): string {
  return `comp_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Create a test user ID
 */
export function createTestUserId(): string {
  return `user_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Create a test driver ID
 */
export function createTestDriverId(): string {
  return `driver_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Create a test shipment ID
 */
export function createTestShipmentId(): string {
  return `ship_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Create mock unassigned shipments for auto-dispatch tests
 */
export function createMockUnassignedShipments(count: number = 3) {
  return Array.from({ length: count }, (_, i) => ({
    _id: createTestShipmentId(),
    companyId: createTestCompanyId(),
    status: 'pending',
    priority: i % 2 === 0 ? 'high' : 'normal',
    pickup: {
      address: `${i + 1} Pickup St`,
      coordinates: { lat: 14.5995 + i * 0.01, lng: 120.9842 + i * 0.01 },
    },
    delivery: {
      address: `${i + 1} Delivery Ave`,
      coordinates: { lat: 14.6095 + i * 0.01, lng: 120.9942 + i * 0.01 },
    },
    package: {
      weight: 5 + i,
      dimensions: { l: 30, w: 20, h: 15 },
      description: `Test package ${i + 1}`,
    },
    timeWindow: {
      start: Date.now(),
      end: Date.now() + 7200000,
    },
  }));
}

/**
 * Create mock active drivers for auto-dispatch tests
 */
export function createMockActiveDrivers(count: number = 3) {
  return Array.from({ length: count }, (_, i) => ({
    _id: createTestDriverId(),
    userId: createTestUserId(),
    companyId: createTestCompanyId(),
    name: `Driver ${i + 1}`,
    status: 'available',
    currentLocation: {
      latitude: 14.5995 + i * 0.01,
      longitude: 120.9842 + i * 0.01,
      timestamp: Date.now(),
      accuracy: 10,
    },
    vehicleId: `vehicle_${i}`,
    performanceMetrics: {
      completionRate: 0.9 + i * 0.02,
      avgDeliveryTime: 1800 - i * 100,
      fraudIncidents: 0,
    },
  }));
}

/**
 * GLOBAL TEST SETUP
 */

beforeAll(() => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.CI = 'true';

  // Setup Genkit test environment
  process.env.GEMINI_API_KEY = 'test-api-key';
  process.env.FIREBASE_PROJECT_ID = 'test-project';

  // Suppress console output in tests (unless debugging)
  if (!process.env.DEBUG_TESTS) {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  }
});

afterEach(() => {
  // Clear all mocks between tests
  vi.clearAllMocks();
  clearLLMStubs();
  clearExternalAPIMocks();
  clearConvexToolMocks();
});

/**
 * TEST HELPERS
 *
 * Re-exports utilities from ai/lib/utils.ts to avoid code duplication
 */

// Re-export utility functions for use in tests
export {
  isValidCoordinate,
  formatCurrency,
  formatDuration,
  formatDistance,
  generateId,
  isValidEmail,
  isValidPhoneNumber,
  sanitizeInput,
  truncateForTokens,
} from '../lib/utils';

// Re-export delay and haversineDistance which are imported at top level
export { delay, haversineDistance };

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
    await delay(50);
  }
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
 * Assert that an AI response has the expected structure
 *
 * USAGE:
 *   assertAIResponseStructure(result, {
 *     requiredFields: ['recommendations', 'reasoning'],
 *   });
 */
export function assertAIResponseStructure(
  response: any,
  config: {
    requiredFields: string[];
    optionalFields?: string[];
  }
): void {
  config.requiredFields.forEach((field) => {
    if (!(field in response)) {
      throw new Error(`AI response missing required field: ${field}`);
    }
  });

  // Validate types if needed
  if ('recommendations' in response && !Array.isArray(response.recommendations)) {
    throw new Error('AI response field "recommendations" must be an array');
  }
}

/**
 * COST TRACKING MOCKS
 */

/**
 * Mock AI cost tracking for testing
 *
 * USAGE:
 *   mockAICost({
 *     model: 'gemini-2.0-flash',
 *     inputTokens: 1000,
 *     outputTokens: 500,
 *     costUSD: 0.0015,
 *   });
 */
export function mockAICost(cost: {
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUSD: number;
}) {
  vi.stubGlobal('MOCK_AI_COST', cost);
}

/**
 * Get mocked AI cost
 */
export function getMockedAICost() {
  return (globalThis as Record<string, unknown>)['MOCK_AI_COST'];
}

/**
 * GEOGRAPHY HELPERS (for GPS and mapping tests)
 *
 * Note: haversineDistance is already imported from ai/lib/utils.ts above
 * This section provides wrapper functions for convenience
 */

/**
 * Wrapper function to call haversineDistance with coordinate objects
 *
 * USAGE:
 *   const distance = calculateDistance(
 *     { lat: 14.5995, lng: 120.9842 },
 *     { lat: 14.6095, lng: 120.9942 }
 *   );
 */
export function calculateDistance(
  coord1: { lat: number; lng: number },
  coord2: { lat: number; lng: number }
): number {
  // haversineDistance is already imported from utils.ts
  return haversineDistance(coord1.lat, coord1.lng, coord2.lat, coord2.lng);
}

/**
 * RE-EXPORT VITEST UTILITIES
 */
export * from 'vitest';
