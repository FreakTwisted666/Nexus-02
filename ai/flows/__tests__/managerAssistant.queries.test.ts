/**
 * NEXUS Fleet Management Platform
 *
 * Manager Assistant Flow - Query Types Tests
 *
 * Tests shipment queries, driver queries, fleet stats, and intent detection.
 *
 * @module ai/flows/__tests__/managerAssistant.queries
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { z } from 'zod';
import {
  createMockFlowContext,
  createMockDriver,
  createMockShipment,
  testHelpers,
} from './testUtils';
import { createMockGenkitAi } from '../../__tests__/mocks/genkit';

// Mock Genkit config before importing the flow
const mockAi = createMockGenkitAi({
  generate: vi.fn().mockResolvedValue({
    text: 'Here is the information you requested',
  }),
});

vi.mock('../../genkit.config', () => ({ ai: mockAi }));
vi.mock('../../genkit.config.js', () => ({ ai: mockAi, flowExecutionOptions: {} }));

// Import after mocking
import { managerAssistantFlow } from '../managerAssistant';

describe('Manager Assistant Flow - Query Types', () => {
  let mockContext: ReturnType<typeof createMockFlowContext>;

  beforeEach(() => {
    mockContext = createMockFlowContext();
    vi.clearAllMocks();
  });

  describe('T029.1: Shipment Queries', () => {
    it('should query pending shipments', async () => {
      const input = {
        message: 'Show me pending shipments',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockShipments = [
        createMockShipment({ _id: 'ship_001', priority: 'urgent' }),
        createMockShipment({ _id: 'ship_002', priority: 'high' }),
        createMockShipment({ _id: 'ship_003', priority: 'medium' }),
      ];

      mockContext.runQuery.mockResolvedValueOnce(mockShipments);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'shipments:queries:listPending',
        {}
      );
      expect(result.toolCalls).toBeDefined();
      expect(result.toolCalls.some((tc: any) => tc.tool === 'getUnassignedShipments')).toBe(true);
    });

    it('should query specific shipment by ID', async () => {
      const input = {
        message: 'Show details for shipment ship_123',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockShipment = createMockShipment({ _id: 'ship_123', priority: 'urgent' });

      mockContext.runQuery.mockResolvedValueOnce([mockShipment]);
      mockContext.runQuery.mockResolvedValueOnce(mockShipment);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'shipments:queries:getById',
        { id: 'ship_123' }
      );
      expect(result.response).toBeDefined();
    });

    it('should filter shipments by status', async () => {
      const input = {
        message: 'Show in-transit shipments',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const inTransitShipments = [
        createMockShipment({ _id: 'ship_001', status: 'in_transit' }),
        createMockShipment({ _id: 'ship_002', status: 'in_transit' }),
      ];

      mockContext.runQuery.mockResolvedValueOnce(inTransitShipments);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
    });

    it('should handle empty shipment list', async () => {
      const input = {
        message: 'Show me pending shipments',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
      expect(result.response).toContain('No pending');
    });

    it('should prioritize shipments by urgency', async () => {
      const input = {
        message: 'Show pending shipments',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockShipments = [
        createMockShipment({ _id: 'ship_003', priority: 'low', createdAt: Date.now() - 100000 }),
        createMockShipment({ _id: 'ship_001', priority: 'urgent', createdAt: Date.now() - 300000 }),
        createMockShipment({ _id: 'ship_002', priority: 'high', createdAt: Date.now() - 200000 }),
      ];

      mockContext.runQuery.mockResolvedValueOnce(mockShipments);

      const result = await managerAssistantFlow(input, mockContext as any);

      // Verify tool was called
      expect(mockContext.runQuery).toHaveBeenCalled();
      expect(result.response).toBeDefined();
    });
  });

  describe('T029.2: Driver Queries', () => {
    it('should query active drivers', async () => {
      const input = {
        message: 'Show me active drivers',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockDrivers = [
        createMockDriver({ _id: 'driver_001', name: 'Juan Dela Cruz', status: 'active' }),
        createMockDriver({ _id: 'driver_002', name: 'Maria Santos', status: 'active' }),
        createMockDriver({ _id: 'driver_003', name: 'Pedro Reyes', status: 'on_route' }),
      ];

      mockContext.runQuery.mockResolvedValueOnce(mockDrivers.slice(0, 2));
      mockContext.runQuery.mockResolvedValueOnce(mockDrivers.slice(2));
      mockContext.runQuery.mockResolvedValueOnce({ lat: 14.5995, lng: 120.9842, timestamp: Date.now() });
      mockContext.runQuery.mockResolvedValueOnce({ lat: 14.5996, lng: 120.9843, timestamp: Date.now() });
      mockContext.runQuery.mockResolvedValueOnce({ lat: 14.5997, lng: 120.9844, timestamp: Date.now() });

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'drivers:listByStatus',
        { companyId: 'comp_abc123', status: 'active' }
      );
      expect(result.toolCalls).toBeDefined();
    });

    it('should query driver location', async () => {
      const input = {
        message: 'Where is driver_001?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockLocation = {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10.5,
        speed: 25.3,
        heading: 180,
        isMockLocation: false,
        isVPNDetected: false,
      };

      mockContext.runQuery.mockResolvedValueOnce(mockLocation);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'gps_logs:getLatest',
        { driverId: 'driver_001' }
      );
      expect(result.response).toBeDefined();
    });

    it('should query driver performance metrics', async () => {
      const input = {
        message: 'Show driver performance',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockDriver = createMockDriver({
        _id: 'driver_001',
        performanceMetrics: {
          completionRate: 0.95,
          avgDeliveryTime: 35,
          fraudIncidents: 0,
        },
      });

      mockContext.runQuery.mockResolvedValueOnce([mockDriver]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
      expect(result.response).toContain('95'); // Completion rate
    });

    it('should filter drivers by status', async () => {
      const input = {
        message: 'Show available drivers',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const availableDrivers = [
        createMockDriver({ _id: 'driver_001', status: 'active' }),
        createMockDriver({ _id: 'driver_002', status: 'active' }),
      ];

      mockContext.runQuery.mockResolvedValueOnce(availableDrivers);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'drivers:listByStatus',
        { companyId: 'comp_abc123', status: 'active' }
      );
    });

    it('should handle missing driver gracefully', async () => {
      const input = {
        message: 'Where is driver_999?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce(null);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
      expect(result.response).toContain('not found');
    });
  });

  describe('T029.3: Fleet Stats Queries', () => {
    it('should query company statistics', async () => {
      const input = {
        message: 'Show today\'s metrics',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockStats = {
        totalDeliveries: 45,
        completedDeliveries: 38,
        pendingDeliveries: 7,
        activeDrivers: 5,
        successRate: 95.5,
      };

      mockContext.runQuery.mockResolvedValueOnce(mockStats);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'companies:getStats',
        { companyId: 'comp_abc123', period: 'today' }
      );
      expect(result.response).toBeDefined();
    });

    it('should query weekly statistics', async () => {
      const input = {
        message: 'Show this week\'s performance',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockStats = {
        totalDeliveries: 320,
        completedDeliveries: 295,
        pendingDeliveries: 25,
        activeDrivers: 8,
        successRate: 92.2,
      };

      mockContext.runQuery.mockResolvedValueOnce(mockStats);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'companies:getStats',
        { companyId: 'comp_abc123', period: 'week' }
      );
    });

    it('should query monthly statistics', async () => {
      const input = {
        message: 'Show monthly metrics',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockStats = {
        totalDeliveries: 1250,
        completedDeliveries: 1180,
        pendingDeliveries: 70,
        activeDrivers: 12,
        successRate: 94.4,
      };

      mockContext.runQuery.mockResolvedValueOnce(mockStats);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'companies:getStats',
        { companyId: 'comp_abc123', period: 'month' }
      );
    });
  });

  describe('T029.4: Exception Queries', () => {
    it('should query open exceptions', async () => {
      const input = {
        message: 'Show me exceptions',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const mockExceptions = [
        {
          _id: 'exc_001',
          type: 'fraud_suspected',
          severity: 'high',
          description: 'Teleportation detected',
          status: 'open',
        },
        {
          _id: 'exc_002',
          type: 'geofence_violation',
          severity: 'medium',
          description: 'Driver outside delivery zone',
          status: 'open',
        },
      ];

      mockContext.runQuery.mockResolvedValueOnce(mockExceptions);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'exceptions:listByCompany',
        { companyId: 'comp_abc123', status: 'open' }
      );
      expect(result.response).toBeDefined();
    });

    it('should filter exceptions by severity', async () => {
      const input = {
        message: 'Show critical exceptions',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const criticalExceptions = [
        {
          _id: 'exc_001',
          type: 'fraud_suspected',
          severity: 'critical',
          description: 'Mock location detected',
          status: 'open',
        },
      ];

      mockContext.runQuery.mockResolvedValueOnce(criticalExceptions);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
    });

    it('should handle no exceptions case', async () => {
      const input = {
        message: 'Show exceptions',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
      expect(result.response).toContain('No open');
    });
  });

  describe('T029.5: Intent Detection', () => {
    it('should detect shipment query intent', async () => {
      const input = {
        message: 'Show me pending shipments',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([]);

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'shipments:queries:listPending',
        {}
      );
    });

    it('should detect driver query intent', async () => {
      const input = {
        message: 'Which drivers are available?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([]);

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'drivers:listByStatus',
        { companyId: 'comp_abc123', status: 'active' }
      );
    });

    it('should detect stats query intent', async () => {
      const input = {
        message: 'What are today\'s metrics?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce({});

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'companies:getStats',
        { companyId: 'comp_abc123', period: 'today' }
      );
    });

    it('should detect exception query intent', async () => {
      const input = {
        message: 'Show me fraud alerts',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([]);

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'exceptions:listByCompany',
        { companyId: 'comp_abc123', status: 'open' }
      );
    });

    it('should detect traffic query intent', async () => {
      const input = {
        message: 'What\'s the traffic like on EDSA?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.response).toBeDefined();
    });

    it('should detect assignment intent', async () => {
      const input = {
        message: 'Assign driver_001 to shipment ship_123',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery
        .mockResolvedValueOnce([createMockShipment()])
        .mockResolvedValueOnce([createMockDriver()]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(result.requiresConfirmation).toBe(true);
    });
  });

  describe('T029.6: Multi-Query Handling', () => {
    it('should handle combined shipment and driver queries', async () => {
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

      expect(result.toolCalls.length).toBeGreaterThan(0);
      expect(result.response).toBeDefined();
    });

    it('should prioritize urgent queries', async () => {
      const input = {
        message: 'Are there any critical exceptions?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([]);

      const result = await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'exceptions:listByCompany',
        expect.anything()
      );
    });
  });

  describe('T029.7: Entity Extraction', () => {
    it('should extract shipment ID from query', async () => {
      const input = {
        message: 'Show details for shipment ship_123',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce([createMockShipment()]);
      mockContext.runQuery.mockResolvedValueOnce(createMockShipment({ _id: 'ship_123' }));

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'shipments:queries:getById',
        { id: 'ship_123' }
      );
    });

    it('should extract driver ID from query', async () => {
      const input = {
        message: 'Where is driver_001?',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce({});

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'gps_logs:getLatest',
        { driverId: 'driver_001' }
      );
    });

    it('should extract time period from query', async () => {
      const input = {
        message: 'Show this week\'s metrics',
        conversationHistory: [],
        companyId: 'comp_abc123',
        userId: 'user_456',
      };

      mockContext.runQuery.mockResolvedValueOnce({});

      await managerAssistantFlow(input, mockContext as any);

      expect(mockContext.runQuery).toHaveBeenCalledWith(
        'companies:getStats',
        { companyId: 'comp_abc123', period: 'week' }
      );
    });
  });
});
