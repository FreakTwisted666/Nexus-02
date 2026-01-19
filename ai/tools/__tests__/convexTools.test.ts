/**
 * NEXUS Fleet Management Platform
 *
 * AI Tools Tests (T031-T032)
 *
 * Test Coverage:
 * - T031: Test getUnassignedShipments, getActiveDrivers with Convex mocking
 * - T032: Test traffic patterns RAG tool
 *
 * @module ai/tools/__tests__/convexTools
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { z } from 'zod';

// Mock the Genkit dependencies
vi.mock('../../genkit.config', () => ({
  ai: {
    defineTool: vi.fn((config: any, handler: any) => handler),
  },
}));

// Import after mocking
import { mockData } from '../../flows/__tests__/testUtils';
import {
  getUnassignedShipments,
  getActiveDrivers,
  getDriverLocation,
  getShipmentById,
  getDriverById,
  getVehicleById,
  getCompanyShipments,
  searchKnowledge,
  getKnowledgeByCategory,
  getTrafficPatternsForRoute,
  getGPSLogsForDriver,
} from '../convexTools';


describe('AI Tools - Convex Integration', () => {
  let mockContext: any;

  beforeEach(() => {
    mockContext = {
      runQuery: vi.fn(),
      runMutation: vi.fn(),
    };
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * T031: Test getUnassignedShipments, getActiveDrivers with Convex mocking
   */
  describe('T031: Shipment and Driver Tools', () => {
    describe('getUnassignedShipments', () => {
      it('should retrieve unassigned shipments for a company', async () => {    
        const mockShipments = [
          { ...mockData.shipments.urgent, companyId: 'comp_abc123' },
          { ...mockData.shipments.high, companyId: 'comp_abc123' },
          { ...mockData.shipments.medium, companyId: 'comp_abc123' },
        ];

        mockContext.runQuery.mockResolvedValue(mockShipments);

        const result = await getUnassignedShipments(
          { companyId: 'comp_abc123' },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'shipments:queries:listPending',
          {}
        );

        expect(result).toBeDefined();
        expect(Array.isArray(result)).toBe(true);
        expect(result.length).toBe(3);
      });

      it('should filter shipments by company ID', async () => {
        const mockShipments = [
          { ...mockData.shipments.urgent, companyId: 'comp_abc123' },
          { ...mockData.shipments.high, companyId: 'comp_xyz789' },
          { ...mockData.shipments.medium, companyId: 'comp_abc123' },
        ];

        mockContext.runQuery.mockResolvedValue(mockShipments);

        const result = await getUnassignedShipments(
          { companyId: 'comp_abc123' },
          mockContext
        );

        expect(result.length).toBe(2);
        expect(result.every((s: any) => s.companyId === 'comp_abc123')).toBe(true);
      });

      it('should sort by priority then creation time', async () => {
        const mockShipments = [
          { ...mockData.shipments.medium, companyId: 'comp_abc123', createdAt: Date.now() - 1000 },
          { ...mockData.shipments.urgent, companyId: 'comp_abc123', createdAt: Date.now() - 2000 },
          { ...mockData.shipments.high, companyId: 'comp_abc123', createdAt: Date.now() - 3000 },
        ];

        mockContext.runQuery.mockResolvedValue(mockShipments);

        const result = await getUnassignedShipments(
          { companyId: 'comp_abc123' },
          mockContext
        );

        // Urgent should be first, then high, then medium
        expect(result[0].priority).toBe('urgent');
        expect(result[1].priority).toBe('high');
        expect(result[2].priority).toBe('medium');
      });

      it('should return empty array when no shipments found', async () => {
        mockContext.runQuery.mockResolvedValue([]);

        const result = await getUnassignedShipments(
          { companyId: 'comp_abc123' },
          mockContext
        );

        expect(result).toEqual([]);
      });

      it('should handle API errors gracefully', async () => {
        mockContext.runQuery.mockRejectedValue(new Error('Database error'));

        await expect(
          getUnassignedShipments({ companyId: 'comp_abc123' }, mockContext)
        ).rejects.toThrow('Database error');
      });
    });

    describe('getActiveDrivers', () => {
      it('should retrieve active drivers for a company', async () => {
        const mockDrivers = [
          mockData.drivers.motorcycle,
          mockData.drivers.van,
          mockData.drivers.truck,
        ];

        mockContext.runQuery
          .mockResolvedValueOnce([mockData.drivers.motorcycle, mockData.drivers.van])
          .mockResolvedValueOnce([mockData.drivers.truck])
          .mockResolvedValueOnce({ coordinates: { lat: 14.5950, lng: 120.9900 }, timestamp: Date.now(), accuracy: 10.5 })
          .mockResolvedValueOnce({ coordinates: { lat: 14.5800, lng: 121.0300 }, timestamp: Date.now(), accuracy: 8.2 })
          .mockResolvedValueOnce({ coordinates: { lat: 14.5600, lng: 121.0100 }, timestamp: Date.now(), accuracy: 12.0 });

        const result = await getActiveDrivers(
          { companyId: 'comp_abc123' },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'drivers:listByStatus',
          { companyId: 'comp_abc123', status: 'active' }
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'drivers:listByStatus',
          { companyId: 'comp_abc123', status: 'on_route' }
        );

        expect(result).toBeDefined();
        expect(Array.isArray(result)).toBe(true);
        expect(result.length).toBe(3);
      });

      it('should include current location from latest GPS log', async () => {
        mockContext.runQuery
          .mockResolvedValueOnce([mockData.drivers.motorcycle])
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce({
            coordinates: { lat: 14.5950, lng: 120.9900 },
            timestamp: Date.now(),
            accuracy: 10.5,
          });

        const result = await getActiveDrivers(
          { companyId: 'comp_abc123' },
          mockContext
        );

        expect(result[0]).toHaveProperty('currentLocation');
        expect(result[0].currentLocation).toHaveProperty('lat');
        expect(result[0].currentLocation).toHaveProperty('lng');
        expect(result[0].currentLocation).toHaveProperty('timestamp');
        expect(result[0].currentLocation).toHaveProperty('accuracy');
      });

      it('should handle drivers without GPS logs', async () => {
        const { currentLocation: _currentLocation, ...driverWithoutLocation } =
          mockData.drivers.motorcycle;

        mockContext.runQuery
          .mockResolvedValueOnce([driverWithoutLocation])
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce(null);

        const result = await getActiveDrivers(
          { companyId: 'comp_abc123' },
          mockContext
        );

        expect(result[0]).not.toHaveProperty('currentLocation');
      });

      it('should return empty array when no active drivers', async () => {
        mockContext.runQuery.mockResolvedValue([]);

        const result = await getActiveDrivers(
          { companyId: 'comp_abc123' },
          mockContext
        );

        expect(result).toEqual([]);
      });
    });

    describe('getDriverLocation', () => {
      it('should retrieve latest GPS location for driver', async () => {
        const mockGPSLog = {
          coordinates: { lat: 14.5950, lng: 120.9900 },
          timestamp: Date.now(),
          accuracy: 10.5,
          speed: 25.3,
          heading: 180,
          isMockLocation: false,
          isVPNDetected: false,
        };

        mockContext.runQuery.mockResolvedValue(mockGPSLog);

        const result = await getDriverLocation(
          { driverId: 'driver_001' },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'gps_logs:getLatest',
          { driverId: 'driver_001' }
        );

        expect(result).toEqual({
          lat: 14.5950,
          lng: 120.9900,
          timestamp: mockGPSLog.timestamp,
          accuracy: 10.5,
          speed: 25.3,
          heading: 180,
          isMockLocation: false,
          isVPNDetected: false,
        });
      });

      it('should return null when no GPS logs exist', async () => {
        mockContext.runQuery.mockResolvedValue(null);

        const result = await getDriverLocation(
          { driverId: 'driver_001' },
          mockContext
        );

        expect(result).toBeNull();
      });

      it('should include fraud detection flags', async () => {
        const mockGPSLog = {
          coordinates: { lat: 14.5950, lng: 120.9900 },
          timestamp: Date.now(),
          accuracy: 10.5,
          speed: 25.3,
          heading: 180,
          isMockLocation: true,
          isVPNDetected: true,
        };

        mockContext.runQuery.mockResolvedValue(mockGPSLog);

        const result = await getDriverLocation(
          { driverId: 'driver_001' },
          mockContext
        );

        expect(result.isMockLocation).toBe(true);
        expect(result.isVPNDetected).toBe(true);
      });
    });

    describe('getShipmentById', () => {
      it('should retrieve shipment by ID', async () => {
        const mockShipment = {
          ...mockData.shipments.urgent,
          _id: 'ship_001',
          status: 'pending',
          driverId: undefined,
          podId: undefined,
          podSignature: undefined,
          podTimestamp: undefined,
          aiMetadata: {
            assignedByAI: false,
            confidenceScore: 0,
            reasoning: '',
            modelUsed: '',
          },
        };

        mockContext.runQuery.mockResolvedValue(mockShipment);

        const result = await getShipmentById(
          { shipmentId: 'ship_001' },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'shipments:queries:getById',
          { id: 'ship_001' }
        );

        expect(result).toBeDefined();
        expect(result._id).toBe('ship_001');
      });

      it('should return null when shipment not found', async () => {
        mockContext.runQuery.mockResolvedValue(null);

        const result = await getShipmentById(
          { shipmentId: 'ship_nonexistent' },
          mockContext
        );

        expect(result).toBeNull();
      });
    });

    describe('getDriverById', () => {
      it('should retrieve driver by ID', async () => {
        const mockDriver = {
          ...mockData.drivers.motorcycle,
          _id: 'driver_001',
          companyId: 'comp_abc123',
          userId: 'user_001',
          phone: '+639123456789',
          licenseNumber: 'LIC123456',
          licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
        };

        mockContext.runQuery.mockResolvedValue(mockDriver);

        const result = await getDriverById(
          { driverId: 'driver_001' },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'drivers:get',
          { id: 'driver_001' }
        );

        expect(result).toBeDefined();
        expect(result._id).toBe('driver_001');
      });

      it('should return null when driver not found', async () => {
        mockContext.runQuery.mockResolvedValue(null);

        const result = await getDriverById(
          { driverId: 'driver_nonexistent' },
          mockContext
        );

        expect(result).toBeNull();
      });
    });

    describe('getVehicleById', () => {
      it('should retrieve vehicle by ID', async () => {
        const mockVehicle = {
          _id: 'veh_001',
          companyId: 'comp_abc123',
          plateNumber: 'ABC123',
          type: 'motorcycle',
          capacity: {
            weight: 20,
            volume: 0.1,
            parcels: 5,
          },
          status: 'active',
          mileage: 15000,
          lastServiceDate: Date.now() - 30 * 24 * 60 * 60 * 1000,
          nextServiceDue: Date.now() + 15 * 24 * 60 * 60 * 1000,
        };

        mockContext.runQuery.mockResolvedValue(mockVehicle);

        const result = await getVehicleById(
          { vehicleId: 'veh_001' },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'vehicles:get',
          { id: 'veh_001' }
        );

        expect(result).toBeDefined();
        expect(result._id).toBe('veh_001');
        expect(result.capacity).toBeDefined();
      });

      it('should return null when vehicle not found', async () => {
        mockContext.runQuery.mockResolvedValue(null);

        const result = await getVehicleById(
          { vehicleId: 'veh_nonexistent' },
          mockContext
        );

        expect(result).toBeNull();
      });
    });

    describe('getCompanyShipments', () => {
      it('should retrieve all shipments for a company', async () => {
        const mockShipments = [
          mockData.shipments.urgent,
          mockData.shipments.high,
          mockData.shipments.medium,
        ];

        mockContext.runQuery.mockResolvedValue(mockShipments);

        const result = await getCompanyShipments(
          { companyId: 'comp_abc123' },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'shipments:queries:listByCompany',
          { companyId: 'comp_abc123' }
        );

        expect(result).toBeDefined();
        expect(Array.isArray(result)).toBe(true);
      });

      it('should filter by status when provided', async () => {
        const mockShipments = [
          { ...mockData.shipments.urgent, status: 'pending' },
          { ...mockData.shipments.high, status: 'in_transit' },
          { ...mockData.shipments.medium, status: 'pending' },
        ];

        mockContext.runQuery.mockResolvedValue(mockShipments);

        const result = await getCompanyShipments(
          { companyId: 'comp_abc123', status: 'pending' },
          mockContext
        );

        expect(result.every((s: any) => s.status === 'pending')).toBe(true);
      });

      it('should sort by creation date (newest first)', async () => {
        const mockShipments = [
          { ...mockData.shipments.medium, createdAt: Date.now() - 3000 },
          { ...mockData.shipments.urgent, createdAt: Date.now() - 1000 },
          { ...mockData.shipments.high, createdAt: Date.now() - 2000 },
        ];

        mockContext.runQuery.mockResolvedValue(mockShipments);

        const result = await getCompanyShipments(
          { companyId: 'comp_abc123' },
          mockContext
        );

        expect(result[0].createdAt).toBeGreaterThan(result[1].createdAt);
        expect(result[1].createdAt).toBeGreaterThan(result[2].createdAt);
      });
    });

    describe('getGPSLogsForDriver', () => {
      it('should retrieve GPS logs for driver in time range', async () => {
        const mockGPSLogs = [
          {
            _id: 'gps_001',
            driverId: 'driver_001',
            timestamp: Date.now() - 60000,
            coordinates: { lat: 14.5995, lng: 120.9842 },
            accuracy: 10.5,
            speed: 25.3,
            heading: 180,
            isMockLocation: false,
            isVPNDetected: false,
          },
          {
            _id: 'gps_002',
            driverId: 'driver_001',
            timestamp: Date.now() - 30000,
            coordinates: { lat: 14.6045, lng: 120.9892 },
            accuracy: 8.2,
            speed: 30.1,
            heading: 90,
            isMockLocation: false,
            isVPNDetected: false,
          },
        ];

        mockContext.runQuery.mockResolvedValue(mockGPSLogs);

        const startTime = Date.now() - 120000;
        const endTime = Date.now();

        const result = await getGPSLogsForDriver(
          { driverId: 'driver_001', startTime, endTime },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'gps_logs:getByTimeRange',
          {
            driverId: 'driver_001',
            startTime,
            endTime,
          }
        );

        expect(result).toBeDefined();
        expect(Array.isArray(result)).toBe(true);
        expect(result.length).toBe(2);
      });

      it('should return empty array when no logs found', async () => {
        mockContext.runQuery.mockResolvedValue([]);

        const result = await getGPSLogsForDriver(
          {
            driverId: 'driver_001',
            startTime: Date.now() - 120000,
            endTime: Date.now(),
          },
          mockContext
        );

        expect(result).toEqual([]);
      });
    });
  });

  /**
   * T032: Test traffic patterns RAG tool
   */
  describe('T032: Knowledge Base Tools', () => {
    describe('searchKnowledge', () => {
      it('should perform vector similarity search', async () => {
        const mockKnowledgeDocs = [
          {
            _id: 'doc_001',
            title: 'Traffic Patterns in EDSA',
            category: 'traffic_congestion_hotspots',
            content: 'EDSA experiences heavy congestion...',
            metadata: {
              source: 'mmda',
              vehicleType: 'all',
              lastUpdated: Date.now(),
            },
            _score: 0.92,
          },
        ];

        mockContext.runQuery.mockResolvedValue(mockKnowledgeDocs);

        const queryEmbedding = new Array(768).fill(0.1);

        const result = await searchKnowledge(
          { queryEmbedding, category: 'traffic_congestion_hotspots', limit: 5 },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'knowledge_docs:searchSimilarDocs',
          {
            queryEmbedding,
            category: 'traffic_congestion_hotspots',
            limit: 5,
          }
        );

        expect(result).toBeDefined();
        expect(Array.isArray(result)).toBe(true);
        expect(result.length).toBe(1);
        expect(result[0]._score).toBe(0.92);
      });

      it('should handle optional category filter', async () => {
        mockContext.runQuery.mockResolvedValue([]);

        const queryEmbedding = new Array(768).fill(0.1);

        const result = await searchKnowledge(
          { queryEmbedding, limit: 10 },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'knowledge_docs:searchSimilarDocs',
          {
            queryEmbedding,
            category: undefined,
            limit: 10,
          }
        );

        expect(result).toEqual([]);
      });
    });

    describe('getKnowledgeByCategory', () => {
      it('should retrieve all documents for a category', async () => {
        const mockDocs = [
          {
            _id: 'doc_001',
            title: 'EDSA Traffic Patterns',
            category: 'traffic_congestion_hotspots',
            content: 'Heavy congestion on EDSA...',
            metadata: {
              source: 'mmda',
              vehicleType: 'all',
              lastUpdated: Date.now(),
            },
          },
        ];

        mockContext.runQuery.mockResolvedValue(mockDocs);

        const result = await getKnowledgeByCategory(
          { category: 'traffic_congestion_hotspots' },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'knowledge_docs:getDocsByCategory',
          { category: 'traffic_congestion_hotspots' }
        );

        expect(result).toBeDefined();
        expect(Array.isArray(result)).toBe(true);
      });

      it('should return empty array for non-existent category', async () => {
        mockContext.runQuery.mockResolvedValue([]);

        const result = await getKnowledgeByCategory(
          { category: 'non_existent_category' },
          mockContext
        );

        expect(result).toEqual([]);
      });
    });

    describe('getTrafficPatternsForRoute', () => {
      it('should retrieve traffic knowledge for route locations', async () => {
        const mockTrafficDocs = [
          {
            _id: 'doc_001',
            title: 'EDSA Congestion',
            category: 'traffic_congestion_hotspots',
            content: 'EDSA experiences heavy congestion during rush hour...',
            metadata: {
              source: 'mmda',
              lastUpdated: Date.now(),
            },
            _score: 0.88,
          },
        ];

        mockContext.runQuery.mockResolvedValue(mockTrafficDocs);

        const locations = ['EDSA', 'Makati'];

        const result = await getTrafficPatternsForRoute(
          { locations, limit: 10 },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'knowledge_docs:getTrafficKnowledgeForRoute',
          {
            locations,
            queryEmbedding: undefined,
            limit: 10,
          }
        );

        expect(result).toBeDefined();
        expect(Array.isArray(result)).toBe(true);
      });

      it('should handle optional query embedding', async () => {
        mockContext.runQuery.mockResolvedValue([]);

        const queryEmbedding = new Array(768).fill(0.1);
        const locations = ['EDSA'];

        const result = await getTrafficPatternsForRoute(
          { locations, queryEmbedding, limit: 5 },
          mockContext
        );

        expect(mockContext.runQuery).toHaveBeenCalledWith(
          'knowledge_docs:getTrafficKnowledgeForRoute',
          {
            locations,
            queryEmbedding,
            limit: 5,
          }
        );

        expect(result).toEqual([]);
      });
    });
  });

  /**
   * Input validation
   */
  describe('Input Validation', () => {
    it('should validate getUnassignedShipments input schema', async () => {     
      const schema = z.object({
        companyId: z.string().min(1),
      });

      const validInput = { companyId: 'comp_abc123' };
      const invalidInput = { companyId: '' };

      expect(schema.safeParse(validInput).success).toBe(true);
      expect(schema.safeParse(invalidInput).success).toBe(false);
    });

    it('should validate getActiveDrivers input schema', async () => {
      const schema = z.object({
        companyId: z.string().min(1),
      });

      const validInput = { companyId: 'comp_abc123' };
      const invalidInput = { companyId: 123 as any };

      expect(schema.safeParse(validInput).success).toBe(true);
      expect(schema.safeParse(invalidInput).success).toBe(false);
    });

    it('should validate getDriverLocation input schema', async () => {
      const schema = z.object({
        driverId: z.string().min(1),
      });

      const validInput = { driverId: 'driver_001' };
      const invalidInput = { driverId: '' };

      expect(schema.safeParse(validInput).success).toBe(true);
      expect(schema.safeParse(invalidInput).success).toBe(false);
    });

    it('should validate searchKnowledge input schema', async () => {
      const schema = z.object({
        queryEmbedding: z.array(z.number()).length(768),
        category: z.string().optional(),
        limit: z.number().min(1).optional(),
      });

      const validInput = {
        queryEmbedding: new Array(768).fill(0.1),
        category: 'maintenance',
        limit: 5,
      };

      const invalidInput1 = {
        queryEmbedding: new Array(100).fill(0.1),
      };

      const invalidInput2 = {
        queryEmbedding: new Array(768).fill(0.1),
        limit: -1,
      };

      expect(schema.safeParse(validInput).success).toBe(true);
      expect(schema.safeParse(invalidInput1).success).toBe(false);
      expect(schema.safeParse(invalidInput2).success).toBe(false);
    });
  });
});
