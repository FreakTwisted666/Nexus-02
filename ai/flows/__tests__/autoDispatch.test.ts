/**
 * NEXUS Fleet Management Platform
 *
 * Auto-Dispatch Flow Tests (T020-T023)
 *
 * Test Coverage:
 * - T020: Input validation with Zod schema
 * - T021: Happy path with mocked shipments and drivers
 * - T022: Cost tracking and AI token logging
 * - T023: Error handling (no drivers, API failures)
 *
 * @module ai/flows/__tests__/autoDispatch
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createMockFlowContext, mockData } from './testUtils';

// Mock the Genkit dependencies
vi.mock('../../genkit.config', () => ({
  ai: {
    defineFlow: vi.fn((config: any, handler: any) => async (input: any, ctx: any) => {
      const parsedInput = config?.inputSchema?.parse ? config.inputSchema.parse(input) : input;
      const result = await handler(parsedInput, ctx);
      return config?.outputSchema?.parse ? config.outputSchema.parse(result) : result;
    }),
    defineTool: vi.fn((config: any, handler: any) => handler),
  },
}));

// Import after mocking
const { autoDispatchFlow, AutoDispatchInputSchema, AutoDispatchOutputSchema } = await import('../autoDispatch');

// Pre-configured mock data sets
const mockShipments = [
  mockData.shipments.urgent,
  mockData.shipments.high,
  mockData.shipments.medium,
];

const mockDrivers = [
  mockData.drivers.motorcycle,
  mockData.drivers.van,
  mockData.drivers.truck,
];

describe('Auto-Dispatch Flow', () => {
  let mockContext: ReturnType<typeof createMockFlowContext>;

  beforeEach(() => {
    mockContext = createMockFlowContext();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * T020: Input validation with Zod schema
   */
  describe('T020: Input Validation', () => {
    it('should validate valid input with all fields', () => {
      const validInput = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 3,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = AutoDispatchInputSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should validate input with default values', () => {
      const minimalInput = {
        companyId: 'comp_abc123',
      };

      const result = AutoDispatchInputSchema.safeParse(minimalInput);
      expect(result.success).toBe(true);

      if (result.success) {
        expect(result.data.timeWindow).toBe('2 hours');
        expect(result.data.maxRecommendations).toBe(3);
        expect(result.data.optimizationGoals).toEqual(['minimize_time', 'maximize_completion_rate']);
      }
    });

    it('should reject invalid companyId (empty string)', () => {
      const invalidInput = {
        companyId: '',
        timeWindow: '2 hours',
      };

      const result = AutoDispatchInputSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should reject invalid timeWindow format', () => {
      const invalidInput = {
        companyId: 'comp_abc123',
        timeWindow: 'invalid-format',
      };

      const result = AutoDispatchInputSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should reject invalid maxRecommendations (negative number)', () => {
      const invalidInput = {
        companyId: 'comp_abc123',
        maxRecommendations: -1,
      };

      const result = AutoDispatchInputSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should reject invalid optimizationGoals', () => {
      const invalidInput = {
        companyId: 'comp_abc123',
        optimizationGoals: ['invalid_goal'] as any,
      };

      const result = AutoDispatchInputSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should accept valid optimization goals', () => {
      const validGoals = [
        'minimize_distance',
        'minimize_time',
        'balance_workload',
        'maximize_completion_rate',
        'prioritize_urgent',
      ] as const;

      validGoals.forEach((goal) => {
        const input = {
          companyId: 'comp_abc123',
          optimizationGoals: [goal],
        };

        const result = AutoDispatchInputSchema.safeParse(input);
        expect(result.success).toBe(true);
      });
    });
  });

  /**
   * T021: Happy path with mocked shipments and drivers
   */
  describe('T021: Happy Path', () => {
    it('should generate recommendations for pending shipments', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce(mockShipments) // listUnassignedShipments
        .mockResolvedValueOnce(mockDrivers); // listActiveDrivers

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 3,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      // Verify structure
      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('alternativeOptions');
      expect(result).toHaveProperty('reasoning');
      expect(result).toHaveProperty('trafficAwareness');

      // Verify recommendations were generated
      expect(result.recommendations).toBeDefined();
      expect(Array.isArray(result.recommendations)).toBe(true);

      // Verify traffic awareness
      expect(result.trafficAwareness).toHaveProperty('rushHourMultiplier');
      expect(result.trafficAwareness).toHaveProperty('affectedRoutes');
      expect(result.trafficAwareness).toHaveProperty('recommendations');
    });

    it('should generate recommendations with high confidence scores', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]]) // Single shipment
        .mockResolvedValueOnce([mockDrivers[0]]); // Single driver

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      expect(result.recommendations.length).toBeGreaterThan(0);

      const recommendation = result.recommendations[0];
      expect(recommendation).toHaveProperty('confidence');
      expect(recommendation.confidence).toBeGreaterThan(0);
      expect(recommendation.confidence).toBeLessThanOrEqual(1);

      // Verify high confidence for good match
      expect(recommendation.confidence).toBeGreaterThan(0.5);
    });

    it('should include reasoning in recommendations', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      expect(result.recommendations[0]).toHaveProperty('reasoning');
      expect(typeof result.recommendations[0].reasoning).toBe('string');
      expect(result.recommendations[0].reasoning.length).toBeGreaterThan(0);
    });

    it('should respect maxRecommendations limit', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce(mockShipments) // 3 shipments
        .mockResolvedValueOnce(mockDrivers); // 3 drivers

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 2,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      expect(result.recommendations.length).toBeLessThanOrEqual(2);
    });

    it('should calculate route information with traffic delays', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      const recommendation = result.recommendations[0];
      expect(recommendation).toHaveProperty('route');
      expect(recommendation.route).toHaveProperty('distance');
      expect(recommendation.route).toHaveProperty('duration');
      expect(recommendation.route).toHaveProperty('trafficDelay');
      expect(recommendation.route).toHaveProperty('congestedAreas');

      // Verify traffic delay is non-negative
      expect(recommendation.route.trafficDelay).toBeGreaterThanOrEqual(0);
    });

    it('should filter drivers by vehicle capacity', async () => {
      // Create a heavy shipment that only the truck can carry
      const heavyShipment = {
        ...mockShipments[0],
        package: {
          weight: 1500, // Too heavy for motorcycle/van
          description: 'Heavy equipment',
        },
      };

      mockContext.runQuery
        .mockResolvedValueOnce([heavyShipment])
        .mockResolvedValueOnce(mockDrivers);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 3,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      // Should only recommend the truck driver
      const recommendedDriverIds = result.recommendations.map((r: any) => r.driverId);
      expect(recommendedDriverIds).toContain('driver_003'); // Truck driver
      expect(recommendedDriverIds).not.toContain('driver_001'); // Motorcycle driver
      expect(recommendedDriverIds).not.toContain('driver_002'); // Van driver
    });
  });

  /**
   * T022: Cost tracking and AI token logging
   */
  describe('T022: Cost Tracking', () => {
    it('should log workflow execution to ai_workflow_runs', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      await autoDispatchFlow(input, mockContext as any);

      // Verify runMutation was called for logging
      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          companyId: 'comp_abc123',
          flowName: 'autoDispatchFlow',
          model: 'gemini-2.0-flash',
          status: 'success',
        })
      );
    });

    it('should track token usage', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      await autoDispatchFlow(input, mockContext as any);

      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          tokensUsed: expect.objectContaining({
            input: expect.any(Number),
            output: expect.any(Number),
            total: expect.any(Number),
          }),
        })
      );
    });

    it('should calculate cost in USD', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      await autoDispatchFlow(input, mockContext as any);

      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          costUSD: expect.any(Number),
        })
      );

      const callArgs = mockContext.runMutation.mock.calls[0][1];
      expect(callArgs.costUSD).toBeGreaterThan(0);
      expect(callArgs.costUSD).toBeLessThan(0.01); // Should be very small
    });

    it('should track latency', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      await autoDispatchFlow(input, mockContext as any);

      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          latencyMs: expect.any(Number),
        })
      );

      const callArgs = mockContext.runMutation.mock.calls[0][1];
      expect(callArgs.latencyMs).toBeGreaterThan(0);
    });

    it('should include traceId in logs', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      await autoDispatchFlow(input, mockContext as any);

      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          traceId: expect.stringContaining('auto_dispatch_'),
        })
      );
    });
  });

  /**
   * T023: Error handling
   */
  describe('T023: Error Handling', () => {
    it('should handle no available shipments gracefully', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([]) // No pending shipments
        .mockResolvedValueOnce(mockDrivers);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 3,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      expect(result.recommendations).toEqual([]);
      expect(result.reasoning).toContain('No pending shipments');
    });

    it('should throw error when no drivers available', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce(mockShipments)
        .mockResolvedValueOnce([]); // No drivers

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 3,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      await expect(autoDispatchFlow(input, mockContext as any)).rejects.toThrow(
        'No active drivers available'
      );
    });

    it('should handle API failures gracefully', async () => {
      mockContext.runQuery.mockRejectedValue(new Error('API connection failed'));

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 3,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      await expect(autoDispatchFlow(input, mockContext as any)).rejects.toThrow();
    });

    it('should log errors to ai_workflow_runs', async () => {
      mockContext.runQuery.mockRejectedValue(new Error('Database error'));

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 3,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      try {
        await autoDispatchFlow(input, mockContext as any);
      } catch (error) {
        // Expected to throw
      }

      // Verify error was logged
      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          status: 'error',
          error: expect.any(String),
        })
      );
    });

    it('should continue execution if logging fails', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      // Simulate logging failure
      mockContext.runMutation.mockRejectedValue(new Error('Logging failed'));

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      // Should not throw despite logging failure
      const result = await autoDispatchFlow(input, mockContext as any);

      expect(result).toBeDefined();
      expect(result.recommendations).toBeDefined();
    });

    it('should handle malformed shipment data', async () => {
      const malformedShipments = [
        {
          _id: 'ship_malformed',
          priority: 'urgent',
          // Missing required fields
          pickup: undefined as any,
          delivery: undefined as any,
          package: undefined as any,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ];

      mockContext.runQuery
        .mockResolvedValueOnce(malformedShipments)
        .mockResolvedValueOnce(mockDrivers);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 3,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      // Should handle gracefully without crashing
      const result = await autoDispatchFlow(input, mockContext as any);

      expect(result).toBeDefined();
    });
  });

  /**
   * Output validation
   */
  describe('Output Validation', () => {
    it('should produce valid output according to schema', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      const validationResult = AutoDispatchOutputSchema.safeParse(result);
      expect(validationResult.success).toBe(true);
    });

    it('should include all required output fields', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      // Verify top-level fields
      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('alternativeOptions');
      expect(result).toHaveProperty('reasoning');
      expect(result).toHaveProperty('trafficAwareness');

      // Verify recommendation structure
      if (result.recommendations.length > 0) {
        const rec = result.recommendations[0];
        expect(rec).toHaveProperty('shipmentId');
        expect(rec).toHaveProperty('driverId');
        expect(rec).toHaveProperty('driverName');
        expect(rec).toHaveProperty('confidence');
        expect(rec).toHaveProperty('reasoning');
        expect(rec).toHaveProperty('estimatedCompletion');
        expect(rec).toHaveProperty('route');
        expect(rec).toHaveProperty('constraints');
      }
    });
  });

  /**
   * Traffic awareness tests
   */
  describe('Traffic Awareness', () => {
    it('should apply rush hour multiplier during rush hours', async () => {
      // Set current hour to 8 AM (morning rush)
      const originalDate = Date;
      const mockDate = vi.fn(() => new Date(originalDate.now())) as any;
      mockDate.now = vi.fn(() => new Date(originalDate.now()).setHours(8, 0, 0, 0));
      global.Date = mockDate;

      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      // Verify rush hour multiplier is applied
      expect(result.trafficAwareness.rushHourMultiplier).toBeGreaterThan(1);

      // Cleanup
      global.Date = originalDate;
    });

    it('should identify congested areas', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockShipments[0]])
        .mockResolvedValueOnce([mockDrivers[0]]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        companyId: 'comp_abc123',
        timeWindow: '2 hours',
        maxRecommendations: 1,
        optimizationGoals: ['minimize_time', 'maximize_completion_rate'] as Array<'minimize_time' | 'minimize_distance' | 'balance_workload' | 'maximize_completion_rate' | 'prioritize_urgent'>,
      };

      const result = await autoDispatchFlow(input, mockContext as any);

      expect(result.trafficAwareness.affectedRoutes).toBeDefined();
      expect(Array.isArray(result.trafficAwareness.affectedRoutes)).toBe(true);
    });
  });
});
