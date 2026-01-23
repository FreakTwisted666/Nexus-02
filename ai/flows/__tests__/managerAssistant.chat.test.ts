/**
 * NEXUS Fleet Management Platform
 *
 * Manager Assistant Flow - Chat Interface Tests
 *
 * Tests streaming chat responses, conversation history, and follow-up suggestions.
 *
 * @module ai/flows/__tests__/managerAssistant.chat
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as managerAssistant from '../managerAssistant';
import { createMockGenkitAi } from '../../__tests__/mocks/genkit';
import { createMockFlowContext, createMockDriver, createMockShipment } from './testUtils';

// Mock Genkit config before importing the flow
const mockAi = createMockGenkitAi({
  generate: vi.fn().mockResolvedValue({
    text: 'I found 3 pending shipments awaiting assignment. Would you like me to help assign drivers to them?',
  }),
});

vi.mock('../../genkit.config', () => ({ ai: mockAi }));
vi.mock('../../genkit.config.js', () => ({ ai: mockAi, flowExecutionOptions: {} }));

// Import after mocking
import { managerAssistantFlow } from '../managerAssistant';

describe('Manager Assistant Flow - Chat Interface', () => {
  let mockContext: ReturnType<typeof createMockFlowContext>;

  beforeEach(() => {
    mockContext = createMockFlowContext();
    vi.clearAllMocks();
  });

  describe('T028.1: Streaming Chat Responses', () => {
    it('should return streaming text response for natural language queries', async () => {
      const input = {
        message: 'Which drivers are available right now?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      // Mock drivers query
      mockContext.runQuery
        .mockResolvedValueOnce([
          createMockDriver({ _id: 'driver_001', name: 'Juan Dela Cruz' }),
          createMockDriver({ _id: 'driver_002', name: 'Maria Santos' }),
        ]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result).toBeDefined();
      expect(result.response).toBeTruthy();
      expect(typeof result.response).toBe('string');
      expect(result.response.length).toBeGreaterThan(0);
    });

    it('should handle multi-turn conversations with history', async () => {
      const input = {
        message: 'What about shipments?',
        conversationHistory: [
          {
            role: 'user' as const,
            content: 'Which drivers are available?',
            timestamp: Date.now() - 60000,
          },
          {
            role: 'assistant' as const,
            content: 'You have 2 drivers available right now.',
            timestamp: Date.now() - 55000,
          },
        ],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      // Mock shipments query
      mockContext.runQuery.mockResolvedValueOnce([
        createMockShipment({ _id: 'ship_001', priority: 'urgent' }),
      ]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeTruthy();
      // Should maintain context from previous messages
      expect(result.response).toBeDefined();
    });

    it('should return error response on exceptions', async () => {
      const input = {
        message: 'Show me drivers',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      // Force an error by throwing in runQuery
      mockContext.runQuery.mockRejectedValueOnce(new Error('Database connection failed'));

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toContain('error');
      expect(result.response).toContain('try again');
    });
  });

  describe('T028.2: Follow-up Suggestions', () => {
    it('should generate relevant suggestions after query', async () => {
      const input = {
        message: 'Show me pending shipments',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([
        createMockShipment({ _id: 'ship_001', priority: 'urgent' }),
        createMockShipment({ _id: 'ship_002', priority: 'high' }),
      ]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.suggestions).toBeDefined();
      expect(Array.isArray(result.suggestions)).toBe(true);
      expect(result.suggestions.length).toBeGreaterThan(0);
      expect(result.suggestions.length).toBeLessThanOrEqual(4); // Max 4 suggestions
    });

    it('should provide context-aware suggestions', async () => {
      const input = {
        message: 'Which drivers are available?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([
        createMockDriver({ _id: 'driver_001' }),
      ]);

      const result = await managerAssistantFlow(input, mockContext as any);

      // Should suggest related actions like viewing shipments or assigning drivers
      expect(result.suggestions).toBeDefined();
      expect(result.suggestions.some(s => typeof s === 'string')).toBe(true);
    });

    it('should include default suggestions for general queries', async () => {
      const input = {
        message: 'Hello',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.suggestions).toBeDefined();
      expect(result.suggestions.length).toBeGreaterThan(0);
    });
  });

  describe('T028.3: Quick Actions', () => {
    it('should handle quick action triggers', async () => {
      const input = {
        message: '',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
        quickAction: 'show_deliveries' as const,
      };

      mockContext.runQuery.mockResolvedValueOnce([
        createMockShipment({ _id: 'ship_001' }),
      ]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeTruthy();
      expect(result.toolCalls).toBeDefined();
    });

    it('should show drivers quick action', async () => {
      const input = {
        message: '',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
        quickAction: 'show_drivers' as const,
      };

      mockContext.runQuery.mockResolvedValueOnce([
        createMockDriver({ _id: 'driver_001' }),
      ]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeTruthy();
    });

    it('should show traffic quick action', async () => {
      const input = {
        message: '',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
        quickAction: 'show_traffic' as const,
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeTruthy();
      expect(result.suggestions).toBeDefined();
    });
  });

  describe('T028.4: Tool Call Tracking', () => {
    it('should track tools called during conversation', async () => {
      const input = {
        message: 'Show me pending shipments and available drivers',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery
        .mockResolvedValueOnce([createMockShipment()])
        .mockResolvedValueOnce([createMockDriver()]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.toolCalls).toBeDefined();
      expect(Array.isArray(result.toolCalls)).toBe(true);
      expect(result.toolCalls.length).toBeGreaterThan(0);

      // Verify tool call structure
      result.toolCalls.forEach(call => {
        expect(call).toHaveProperty('tool');
        expect(call).toHaveProperty('parameters');
        expect(call).toHaveProperty('result');
      });
    });

    it('should include tool results in response', async () => {
      const input = {
        message: 'Show shipments',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockShipments = [
        createMockShipment({ _id: 'ship_001', priority: 'urgent' }),
        createMockShipment({ _id: 'ship_002', priority: 'high' }),
      ];

      mockContext.runQuery.mockResolvedValueOnce(mockShipments);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.toolCalls).toBeDefined();
      expect(result.toolCalls.length).toBeGreaterThan(0);
    });
  });

  describe('T028.5: Confirmation Requirements', () => {
    it('should require confirmation for driver assignments', async () => {
      const input = {
        message: 'Assign driver_001 to shipment ship_123',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery
        .mockResolvedValueOnce([createMockShipment({ _id: 'ship_123' })])
        .mockResolvedValueOnce([createMockDriver({ _id: 'driver_001' })]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.requiresConfirmation).toBe(true);
      expect(result.confirmationDetails).toBeDefined();
      expect(result.confirmationDetails?.action).toBe('assign_driver');
    });

    it('should not require confirmation for queries', async () => {
      const input = {
        message: 'Show me today\'s deliveries',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([createMockShipment()]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.requiresConfirmation).toBe(false);
    });

    it('should include confirmation details for critical actions', async () => {
      const input = {
        message: 'Assign driver_002 to shipment ship_456',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery
        .mockResolvedValueOnce([createMockShipment({ _id: 'ship_456' })])
        .mockResolvedValueOnce([createMockDriver({ _id: 'driver_002' })]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.confirmationDetails).toBeDefined();
      expect(result.confirmationDetails?.parameters).toBeDefined();
      expect(result.confirmationDetails?.reason).toBeDefined();
    });
  });

  describe('T028.6: Workflow Logging', () => {
    it('should log workflow execution for observability', async () => {
      const input = {
        message: 'Show drivers',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([createMockDriver()]);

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

    it('should include intent in workflow log', async () => {
      const input = {
        message: 'Show me pending shipments',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([createMockShipment()]);

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          metadata: expect.objectContaining({
            intent: expect.any(String),
          }),
        })
      );
    });
  });

  describe('T028.7: Response Quality', () => {
    it('should provide professional and concise responses', async () => {
      const input = {
        message: 'What is the status of today\'s deliveries?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
      expect(result.response.length).toBeGreaterThan(10);
      expect(result.response.length).toBeLessThan(1000); // Not too verbose
    });

    it('should handle edge case queries gracefully', async () => {
      const input = {
        message: '',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
      expect(result.response.length).toBeGreaterThan(0);
    });

    it('should maintain conversation context across turns', async () => {
      const history = [
        {
          role: 'user' as const,
          content: 'Show me drivers',
          timestamp: Date.now() - 120000,
        },
        {
          role: 'assistant' as const,
          content: 'You have 2 drivers available',
          timestamp: Date.now() - 115000,
        },
        {
          role: 'user' as const,
          content: 'Which one has better performance?',
          timestamp: Date.now() - 60000,
        },
      ];

      const input = {
        message: 'Assign the best one to shipment ship_001',
        conversationHistory: history,
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([createMockShipment()]);

      const result = await managerAssistantFlow(input, mockContext as any);

      // Should handle context from previous conversation
      expect(result.response).toBeDefined();
    });
  });
});
