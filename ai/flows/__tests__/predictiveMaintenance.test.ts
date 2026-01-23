/**
 * NEXUS Fleet Management Platform
 *
 * Predictive Maintenance Flow Tests (T030)
 *
 * Test Coverage:
 * - T030: RAG queries for vehicle maintenance with mock knowledge base
 *
 * @module ai/flows/__tests__/predictiveMaintenance
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  createMockFlowContext,
  createMockVehicle,
  createMockGPSLog,
  createMockGPSLogSequence,
  createMockKnowledgeDoc,
  mockData,
} from './testUtils';

// Mock the Genkit dependencies
vi.mock('../../genkit.config', () => ({
  ai: {
    defineFlow: vi.fn((config: any, handler: any) => handler),
    defineTool: vi.fn((config: any, handler: any) => handler),
  },
}));

// Import after mocking
const { predictiveMaintenanceFlow } = await import('../predictiveMaintenance');

describe('Predictive Maintenance Flow', () => {
  let mockContext: ReturnType<typeof createMockFlowContext>;

  beforeEach(() => {
    mockContext = createMockFlowContext();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * T030: RAG queries for vehicle maintenance
   */
  describe('T030: RAG Queries and Maintenance Prediction', () => {
    it('should analyze vehicle data and predict maintenance needs', async () => {
      const vehicle = createMockVehicle({
        currentMileage: 15000,
        lastServiceMileage: 14000,
        lastServiceDate: Date.now() - 30 * 24 * 60 * 60 * 1000,
      });

      const gpsLogs = createMockGPSLogSequence('driver_001', 100, Date.now(), 30000);

      const knowledgeDocs = [
        createMockKnowledgeDoc({
          title: 'Brake System Maintenance',
          category: 'maintenance',
          content: 'Common brake issues: squeaking, grinding, reduced stopping power. Cost: 3500 pesos for pad replacement.',
        }),
        createMockKnowledgeDoc({
          title: 'Tire Wear Patterns',
          category: 'maintenance',
          content: 'Uneven tire wear indicates alignment issues. Cost: 2000 pesos for alignment.',
        }),
      ];

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(gpsLogs)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(knowledgeDocs);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
        options: {
          analysisDepth: 'standard' as const,
          includeCostEstimates: true,
          includePreventiveActions: true,
        },
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      expect(result).toHaveProperty('vehicleId');
      expect(result).toHaveProperty('analysisDate');
      expect(result).toHaveProperty('prediction');

      expect(result.prediction).toHaveProperty('predictedIssues');
      expect(result.prediction).toHaveProperty('urgency');
      expect(result.prediction).toHaveProperty('confidence');
      expect(result.prediction).toHaveProperty('recommendations');
      expect(result.prediction).toHaveProperty('knowledgeReferences');
    });

    it('should query knowledge base with RAG', async () => {
      const vehicle = createMockVehicle();
      const gpsLogs = createMockGPSLogSequence('driver_001', 10);

      const knowledgeDocs = [
        createMockKnowledgeDoc({
          _id: 'doc_001',
          title: 'Engine Oil Change Schedule',
          category: 'maintenance',
          content: 'Change oil every 5000 km. Cost: 1500 pesos.',
          _score: 0.92,
        }),
      ];

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(gpsLogs)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(knowledgeDocs);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      // Verify RAG was called
      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'knowledge_docs:searchSimilarDocs',
        expect.objectContaining({
          queryEmbedding: expect.any(Array),
          category: 'maintenance',
          limit: 8,
        })
      );

      // Verify knowledge references are included
      expect(result.prediction.knowledgeReferences).toBeDefined();
      expect(Array.isArray(result.prediction.knowledgeReferences)).toBe(true);
      expect(result.prediction.knowledgeReferences.length).toBeGreaterThan(0);

      const firstRef = result.prediction.knowledgeReferences[0];
      expect(firstRef).toHaveProperty('docId');
      expect(firstRef).toHaveProperty('title');
      expect(firstRef).toHaveProperty('relevance');
      expect(firstRef).toHaveProperty('category');
    });

    it('should analyze harsh driving patterns from GPS logs', async () => {
      const vehicle = createMockVehicle();

      // Create GPS logs with harsh driving events
      const harshDrivingLogs = [
        createMockGPSLog({ speed: 5, timestamp: Date.now() - 60000 }),
        createMockGPSLog({ speed: 20, timestamp: Date.now() - 50000 }), // Rapid acceleration
        createMockGPSLog({ speed: 15, timestamp: Date.now() - 40000 }),
        createMockGPSLog({ speed: 5, timestamp: Date.now() - 30000 }), // Hard braking
        createMockGPSLog({ speed: 10, timestamp: Date.now() - 20000 }),
      ];

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(harshDrivingLogs)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      // Verify harsh driving was analyzed
      expect(result.prediction.analysisFactors.harshDrivingEvents).toBeGreaterThan(0);

      // Should recommend component checks based on harsh driving
      const hasComponentRecommendation = result.prediction.predictedIssues.some(
        (issue: string) => issue.toLowerCase().includes('component') ||
                           issue.toLowerCase().includes('stress') ||
                           issue.toLowerCase().includes('wear')
      );
      expect(hasComponentRecommendation).toBe(true);
    });

    it('should calculate maintenance urgency based on multiple factors', async () => {
      const vehicle = createMockVehicle({
        lastServiceDate: Date.now() - 200 * 24 * 60 * 60 * 1000, // 200 days ago
        lastServiceMileage: 10000,
        currentMileage: 20000, // 10000 km since last service
      });

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      // Verify urgency calculation
      expect(result.prediction.urgency).toMatch(/^(immediate|week|month|quarter)$/);
      expect(result.prediction.confidence).toBeGreaterThan(0);
      expect(result.prediction.confidence).toBeLessThanOrEqual(1);

      // With 200 days and 10000 km since last service, urgency should be 'week'
      expect(result.prediction.urgency).toBe('week');
    });

    it('should include cost estimates in recommendations', async () => {
      const vehicle = createMockVehicle();
      const gpsLogs = createMockGPSLogSequence('driver_001', 10);

      const knowledgeDocs = [
        createMockKnowledgeDoc({
          title: 'Brake Pad Replacement',
          category: 'maintenance',
          content: 'Replace brake pads: 3500 pesos. Labor: 2-3 hours.',
        }),
      ];

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(gpsLogs)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(knowledgeDocs);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
        options: {
          analysisDepth: 'standard' as const,
          includeCostEstimates: true,
          includePreventiveActions: true,
        },
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      expect(result.prediction.recommendations).toBeDefined();
      expect(Array.isArray(result.prediction.recommendations)).toBe(true);

      if (result.prediction.recommendations.length > 0) {
        const firstRec = result.prediction.recommendations[0];
        expect(firstRec).toHaveProperty('estimatedCost');
        expect(firstRec.estimatedCost).toHaveProperty('php');
        expect(firstRec.estimatedCost).toHaveProperty('usd');
        expect(typeof firstRec.estimatedCost.php).toBe('number');
        expect(typeof firstRec.estimatedCost.usd).toBe('number');
      }
    });

    it('should provide preventive actions', async () => {
      const vehicle = createMockVehicle();

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
        options: {
          analysisDepth: 'standard' as const,
          includeCostEstimates: true,
          includePreventiveActions: true,
        },
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      expect(result.prediction.preventiveActions).toBeDefined();
      expect(Array.isArray(result.prediction.preventiveActions)).toBe(true);
      expect(result.prediction.preventiveActions.length).toBeGreaterThan(0);

      // Check for common preventive actions
      const actions = result.prediction.preventiveActions.join(' ');
      expect(actions.toLowerCase()).toMatch(/check|inspect|monitor|schedule/);
    });

    it('should include next service date', async () => {
      const vehicle = createMockVehicle();

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      expect(result.prediction.nextServiceDate).toBeDefined();
      expect(typeof result.prediction.nextServiceDate).toBe('number');
      expect(result.prediction.nextServiceDate).toBeGreaterThan(Date.now());
    });

    it('should include analysis factors in output', async () => {
      const vehicle = createMockVehicle({
        currentMileage: 15000,
        lastServiceMileage: 10000,
        lastServiceDate: Date.now() - 60 * 24 * 60 * 60 * 1000,
      });

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      expect(result.prediction.analysisFactors).toBeDefined();
      expect(result.prediction.analysisFactors).toHaveProperty('daysSinceLastService');
      expect(result.prediction.analysisFactors).toHaveProperty('mileageSinceLastService');
      expect(result.prediction.analysisFactors).toHaveProperty('harshDrivingEvents');
      expect(result.prediction.analysisFactors).toHaveProperty('vehicleAge');
      expect(result.prediction.analysisFactors).toHaveProperty('knownIssues');
      expect(result.prediction.analysisFactors).toHaveProperty('environmentalFactors');

      // Verify calculated values
      expect(result.prediction.analysisFactors.mileageSinceLastService).toBe(5000);
    });
  });

  /**
   * Logging and observability
   */
  describe('Logging and Observability', () => {
    it('should log workflow execution to ai_workflow_runs', async () => {
      const vehicle = createMockVehicle();

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      await predictiveMaintenanceFlow(input, mockContext as any);

      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          companyId: 'comp_abc123',
          flowName: 'predictiveMaintenanceFlow',
          status: 'success',
        })
      );
    });

    it('should track token usage and cost', async () => {
      const vehicle = createMockVehicle();

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      await predictiveMaintenanceFlow(input, mockContext as any);

      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          tokensUsed: expect.objectContaining({
            input: expect.any(Number),
            output: expect.any(Number),
            total: expect.any(Number),
          }),
          costUSD: expect.any(Number),
        })
      );
    });

    it('should create maintenance reminder for high urgency', async () => {
      const vehicle = createMockVehicle({
        lastServiceDate: Date.now() - 200 * 24 * 60 * 60 * 1000,
        lastServiceMileage: 10000,
        currentMileage: 20000,
      });

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      await predictiveMaintenanceFlow(input, mockContext as any);

      // Should create maintenance reminder for 'week' urgency
      const reminderCalls = mockContext.runMutation.mock.calls.filter(
        (call: unknown[]) => call[0] === 'maintenance_reminders:create'
      );

      expect(reminderCalls.length).toBeGreaterThan(0);
    });
  });

  /**
   * Edge cases
   */
  describe('Edge Cases', () => {
    it('should handle vehicle with no GPS logs', async () => {
      const vehicle = createMockVehicle();

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      expect(result).toBeDefined();
      expect(result.prediction.analysisFactors.harshDrivingEvents).toBe(0);
    });

    it('should handle vehicle with no maintenance history', async () => {
      const vehicle = createMockVehicle({
        lastServiceDate: undefined,
        lastServiceMileage: 0,
      });

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      expect(result).toBeDefined();
      // Should default to 1 year (365 days) if no service date
      expect(result.prediction.analysisFactors.daysSinceLastService).toBe(365);
    });

    it('should handle no knowledge base results', async () => {
      const vehicle = createMockVehicle();

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        vehicleId: 'veh_001',
        companyId: 'comp_abc123',
      };

      const result = await predictiveMaintenanceFlow(input, mockContext as any);

      expect(result).toBeDefined();
      expect(result.prediction.knowledgeReferences).toBeDefined();
    });

    it('should handle different analysis depths', async () => {
      const vehicle = createMockVehicle();

      mockContext.runQuery
        .mockResolvedValueOnce(vehicle)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce([]);

      mockContext.runMutation.mockResolvedValue(undefined);

      const depths: Array<'basic' | 'standard' | 'comprehensive'> = [
        'basic',
        'standard',
        'comprehensive',
      ];

      for (const depth of depths) {
        const input = {
          vehicleId: 'veh_001',
          companyId: 'comp_abc123',
          options: {
            analysisDepth: depth,
            includeCostEstimates: true,
            includePreventiveActions: true,
          },
        };

        const result = await predictiveMaintenanceFlow(input, mockContext as any);

        expect(result).toBeDefined();
        expect(result.prediction).toBeDefined();
      }
    });
  });
});
