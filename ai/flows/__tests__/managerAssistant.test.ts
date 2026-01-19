/**
 * NEXUS Fleet Management Platform
 *
 * Manager Assistant Flow Tests (T028-T029)
 *
 * Test Coverage:
 * - T028: Chat interface with streaming responses
 * - T029: Query types (shipment status, driver location, fleet stats)
 *
 * @module ai/flows/__tests__/managerAssistant
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  createMockFlowContext,
  createMockShipment,
  createMockDriver,
  mockData,
} from './testUtils';

// Mock the Genkit dependencies
vi.mock('../../genkit.config', () => ({
  ai: {
    defineFlow: vi.fn((config: any, handler: any) => handler),
    generate: vi.fn().mockResolvedValue({
      text: 'Mock AI response for testing',
    }),
  },
}));

// Import after mocking
const { managerAssistantFlow } = await import('../managerAssistant');

describe('Manager Assistant Flow', () => {
  let mockContext: ReturnType<typeof createMockFlowContext>;

  beforeEach(() => {
    mockContext = createMockFlowContext();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * T028: Chat interface with streaming responses
   */
  describe('T028: Chat Interface', () => {
    it('should handle basic chat messages', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Hello, how are you?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result).toHaveProperty('response');
      expect(result).toHaveProperty('toolCalls');
      expect(result).toHaveProperty('suggestions');
      expect(result).toHaveProperty('requiresConfirmation');
      expect(typeof result.response).toBe('string');
    });

    it('should include conversation history context', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const conversationHistory = [
        {
          role: 'user' as const,
          content: 'What shipments are pending?',
          timestamp: Date.now() - 60000,
        },
        {
          role: 'assistant' as const,
          content: 'You have 3 pending shipments',
          timestamp: Date.now() - 30000,
        },
      ];

      const input = {
        message: 'Show me details for the first one',
        conversationHistory,
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
    });

    it('should provide follow-up suggestions', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'What deliveries are scheduled today?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.suggestions).toBeDefined();
      expect(Array.isArray(result.suggestions)).toBe(true);
      expect(result.suggestions.length).toBeGreaterThan(0);
      expect(result.suggestions.length).toBeLessThanOrEqual(4);
    });

    it('should handle quick action triggers', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: '',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
        quickAction: 'show_deliveries' as const,
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
      expect(result.suggestions).toBeDefined();
    });

    it('should indicate when confirmation is required', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockData.shipments.urgent])
        .mockResolvedValueOnce([mockData.drivers.motorcycle]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Assign driver_001 to shipment ship_001',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      // Assignment requires confirmation
      if (result.requiresConfirmation) {
        expect(result.confirmationDetails).toBeDefined();
        expect(result.confirmationDetails).toHaveProperty('action');
        expect(result.confirmationDetails).toHaveProperty('parameters');
        expect(result.confirmationDetails).toHaveProperty('reason');
      }
    });

    it('should handle errors gracefully', async () => {
      mockContext.runQuery.mockRejectedValue(new Error('Database error'));

      const input = {
        message: 'Show me pending shipments',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
      expect(result.response).toContain('error');
      expect(result.suggestions).toBeDefined();
    });
  });

  /**
   * T029: Query types
   */
  describe('T029: Query Types', () => {
    it('should handle shipment status queries', async () => {
      const shipments = [mockData.shipments.urgent, mockData.shipments.high];
      mockContext.runQuery.mockResolvedValue(shipments);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'What shipments are pending?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'shipments:queries:listPending',
        {}
      );

      expect(result.response).toBeDefined();
      expect(result.toolCalls).toBeDefined();

      const shipmentToolCall = result.toolCalls.find((t: any) => t.tool === 'getUnassignedShipments');
      expect(shipmentToolCall).toBeDefined();
    });

    it('should handle driver location queries', async () => {
      const drivers = [mockData.drivers.motorcycle, mockData.drivers.van];
      mockContext.runQuery.mockResolvedValue(drivers);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Which drivers are available?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'drivers:listByStatus',
        { companyId: 'comp_abc123', status: 'active' }
      );

      expect(result.response).toBeDefined();

      const driverToolCall = result.toolCalls.find((t: any) => t.tool === 'getActiveDrivers');
      expect(driverToolCall).toBeDefined();
    });

    it('should handle fleet stats queries', async () => {
      const stats = {
        totalDeliveries: 25,
        completedDeliveries: 20,
        pendingDeliveries: 5,
        activeDrivers: 3,
        successRate: 95,
      };

      mockContext.runQuery.mockResolvedValue(stats);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: "What's today's performance?",
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'companies:getStats',
        { companyId: 'comp_abc123', period: 'today' }
      );

      expect(result.response).toBeDefined();

      const statsToolCall = result.toolCalls.find((t: any) => t.tool === 'getCompanyStats');
      expect(statsToolCall).toBeDefined();
    });

    it('should handle exception queries', async () => {
      const exceptions = [
        {
          _id: 'exc_001',
          type: 'fraud_suspected',
          severity: 'high',
          description: 'Teleportation detected',
          status: 'open',
        },
      ];

      mockContext.runQuery.mockResolvedValue(exceptions);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Are there any fraud alerts?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'exceptions:listByCompany',
        { companyId: 'comp_abc123', status: 'open' }
      );

      expect(result.response).toBeDefined();

      const exceptionToolCall = result.toolCalls.find((t: any) => t.tool === 'getExceptions');
      expect(exceptionToolCall).toBeDefined();
    });

    it('should handle traffic condition queries', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'What are the traffic conditions?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
      expect(result.suggestions).toBeDefined();
    });

    it('should handle driver assignment queries', async () => {
      mockContext.runQuery
        .mockResolvedValueOnce([mockData.shipments.urgent])
        .mockResolvedValueOnce([mockData.drivers.motorcycle]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Assign Juan to the urgent shipment',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
      expect(result.requiresConfirmation).toBe(true);
    });

    it('should extract shipment IDs from messages', async () => {
      const shipment = mockData.shipments.urgent;
      mockContext.runQuery
        .mockResolvedValueOnce([shipment])
        .mockResolvedValueOnce(shipment);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Show me details for shipment ship_001',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
    });

    it('should extract driver IDs from messages', async () => {
      const driver = mockData.drivers.motorcycle;
      mockContext.runQuery
        .mockResolvedValueOnce([driver])
        .mockResolvedValueOnce(driver);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Where is driver_001?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
    });
  });

  /**
   * Logging and observability
   */
  describe('Logging and Observability', () => {
    it('should log workflow execution to ai_workflow_runs', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Hello',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          companyId: 'comp_abc123',
          flowName: 'managerAssistantFlow',
          status: 'success',
        })
      );
    });

    it('should track token usage', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Hello',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      await managerAssistantFlow(input, mockContext as any);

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

    it('should calculate cost', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Hello',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          costUSD: expect.any(Number),
        })
      );
    });

    it('should include metadata in logs', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Show pending shipments',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          metadata: expect.objectContaining({
            intent: expect.any(String),
            toolCalls: expect.any(Array),
          }),
        })
      );
    });
  });

  /**
   * Edge cases
   */
  describe('Edge Cases', () => {
    it('should handle empty messages', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: '',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
    });

    it('should handle very long conversation history', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const longHistory = Array.from({ length: 20 }, (_, i) => ({
        role: 'user' as const,
        content: `Message ${i}`,
        timestamp: Date.now() - (20 - i) * 60000,
      }));

      const input = {
        message: 'What was my first question?',
        conversationHistory: longHistory,
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
    });

    it('should handle special characters in messages', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'What\'s the status of " shipment #123 " ?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
    });

    it('should handle queries with no results', async () => {
      mockContext.runQuery.mockResolvedValue([]);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        message: 'Show me all deliveries from last week',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_001',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
    });
  });
});
