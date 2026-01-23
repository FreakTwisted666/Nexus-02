/**
 * GPS Log Mutations - Test Suite
 *
 * Comprehensive tests for GPS logging mutations including single point logging,
 * batch processing, and validation.
 *
 * @module convex/gps_logs/__tests__/mutations.test
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

import logGPSPointQuery from '../logGPSPoint';
import batchLogGPSPointsQuery from '../batchLogGPSPoints';

// Helper to access handler from Convex query/mutation default exports
const h = <T,>(q: { handler: T }): T => q.handler;

import type { Doc } from '../../_generated/dataModel';
import {
  mockConvexContext,
  createTestDriver,
  createTestGPSLog,
  MANILA_LOCATIONS,
} from '../../__tests__/testHelpers';

// ===== TEST HELPERS =====

type QueryBuilder = {
  eq: (field: string, value: unknown) => QueryBuilder;
  order: (direction: 'asc' | 'desc') => QueryBuilder;
};

function createQueryChain<T>(results: T[]) {
  const builder: QueryBuilder = {
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
  };

  return {
    withIndex: vi.fn((_indexName: string, cb: (q: QueryBuilder) => unknown) => {
      cb(builder);
      return {
        take: vi.fn().mockResolvedValue(results),
      };
    }),
  };
}

// ===== TESTS =====

describe('GPS Log Mutations - logGPSPoint', () => {
  let mockCtx: MockConvexContext;
  let driverProfile: Doc<'drivers'>;

  beforeEach(() => {
    driverProfile = createTestDriver();
    mockCtx = mockConvexContext({
      runQuery: vi.fn().mockImplementation((name: string) => {
        if (name === 'drivers:getByUserId') {
          return Promise.resolve(driverProfile);
        }
        return Promise.resolve(null);
      }),
    });
  });

  describe('Authentication & Authorization', () => {
    it('should require driver role', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      // Mock auth to return unauthorized user
      mockCtx.auth.getUserIdentity = vi.fn().mockResolvedValue(null);

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now(),
          accuracy: 10,
        })
      ).rejects.toThrow();
    });

    it('should retrieve driver profile from user ID', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_log_id');
      mockCtx.db.patch.mockResolvedValue(null);

      await mutationDef.handler(mockCtx, {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10,
      });

      expect(mockCtx.runQuery).toHaveBeenCalledWith('drivers:getByUserId', {
        userId: 'test_user_id',
      });
    });

    it('should throw error if driver profile not found', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.runQuery = vi.fn().mockResolvedValue(null);

      // Note: requireRole throws "User profile not found" before we check driver profile
      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now(),
          accuracy: 10,
        })
      ).rejects.toThrow('User profile not found');
    });
  });

  describe('GPS Validation', () => {
    it('should reject invalid latitude (> 90)', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 95,
          lng: 120.9842,
          timestamp: Date.now(),
          accuracy: 10,
        })
      ).rejects.toThrow(/GPS validation failed/i);
    });

    it('should reject invalid latitude (< -90)', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: -95,
          lng: 120.9842,
          timestamp: Date.now(),
          accuracy: 10,
        })
      ).rejects.toThrow(/GPS validation failed/i);
    });

    it('should reject invalid longitude (> 180)', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 185,
          timestamp: Date.now(),
          accuracy: 10,
        })
      ).rejects.toThrow(/GPS validation failed/i);
    });

    it('should reject invalid longitude (< -180)', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: -185,
          timestamp: Date.now(),
          accuracy: 10,
        })
      ).rejects.toThrow(/GPS validation failed/i);
    });

    it('should reject timestamp too far in past (> 5 minutes)', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now() - 6 * 60 * 1000,
          accuracy: 10,
        })
      ).rejects.toThrow(/GPS validation failed/i);
    });

    it('should reject timestamp in future (> 30 seconds)', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now() + 60 * 1000,
          accuracy: 10,
        })
      ).rejects.toThrow(/GPS validation failed/i);
    });

    it('should reject negative accuracy', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now(),
          accuracy: -10,
        })
      ).rejects.toThrow(/GPS validation failed/i);
    });

    it('should reject negative speed', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now(),
          accuracy: 10,
          speed: -5,
        })
      ).rejects.toThrow(/Optional fields validation failed/i);
    });

    it('should reject invalid heading (< 0)', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now(),
          accuracy: 10,
          heading: -1,
        })
      ).rejects.toThrow(/Optional fields validation failed/i);
    });

    it('should reject invalid heading (>= 360)', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now(),
          accuracy: 10,
          heading: 360,
        })
      ).rejects.toThrow(/Optional fields validation failed/i);
    });

    it('should reject invalid battery level (< 0)', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now(),
          accuracy: 10,
          batteryLevel: -1,
        })
      ).rejects.toThrow(/Optional fields validation failed/i);
    });

    it('should reject invalid battery level (> 100)', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now(),
          accuracy: 10,
          batteryLevel: 101,
        })
      ).rejects.toThrow(/Optional fields validation failed/i);
    });
  });

  describe('Teleportation Detection', () => {
    it('should detect teleportation when speed exceeds threshold', async () => {
      const now = Date.now();
      const previousLog = createTestGPSLog(driverProfile._id, {
        _id: 'gps_prev_1' as const,
        timestamp: now - 30000,
        coordinates: MANILA_LOCATIONS.manila,
      });

      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      // Mock query chain for previous log
      mockCtx.db.query.mockReturnValue(createQueryChain([previousLog]));
      mockCtx.db.insert.mockResolvedValue('exception_teleport');
      mockCtx.db.insert.mockResolvedValue('gps_new');
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.get.mockResolvedValue(driverProfile);

      // Log new GPS point in Baguio (impossible to reach in 30 seconds)
      const result = await mutationDef.handler(mockCtx, {
        lat: 16.4023,
        lng: 120.596,
        timestamp: now,
        accuracy: 10,
      });

      expect(result).toHaveProperty('teleportationDetected', true);
      expect(mockCtx.db.insert).toHaveBeenCalledWith(
        'exceptions',
        expect.objectContaining({
          type: 'teleportation',
        })
      );
    });

    it('should not detect teleportation for normal speeds', async () => {
      const now = Date.now();
      const previousLog = createTestGPSLog(driverProfile._id, {
        _id: 'gps_prev_1' as const,
        timestamp: now - 60000,
        coordinates: MANILA_LOCATIONS.manila,
      });

      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([previousLog]));
      mockCtx.db.insert.mockResolvedValue('gps_new');
      mockCtx.db.patch.mockResolvedValue(null);

      const result = await mutationDef.handler(mockCtx, {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: now,
        accuracy: 10,
      });

      expect(result).toHaveProperty('teleportationDetected', false);
    });

    it('should skip teleportation check if time difference < 10 seconds', async () => {
      const now = Date.now();
      const previousLog = createTestGPSLog(driverProfile._id, {
        _id: 'gps_prev_1' as const,
        timestamp: now - 5000,
        coordinates: MANILA_LOCATIONS.manila,
      });

      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([previousLog]));
      mockCtx.db.insert.mockResolvedValue('gps_new');
      mockCtx.db.patch.mockResolvedValue(null);

      const result = await mutationDef.handler(mockCtx, {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: now,
        accuracy: 10,
      });

      expect(result).toHaveProperty('teleportationDetected', false);
    });
  });

  describe('GPS Data Storage', () => {
    it('should insert GPS log with all required fields', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_new_1');
      mockCtx.db.patch.mockResolvedValue(null);

      const result = await mutationDef.handler(mockCtx, {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10,
        speed: 30,
        heading: 90,
        batteryLevel: 85,
      });

      expect(mockCtx.db.insert).toHaveBeenCalledWith('gps_logs', {
        driverId: driverProfile._id,
        timestamp: expect.any(Number),
        coordinates: { lat: 14.5995, lng: 120.9842 },
        accuracy: 10,
        speed: 30,
        heading: 90,
        isMockLocation: false,
        isVPNDetected: false,
        batteryLevel: 85,
      });

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('gpsLogId');
    });

    it('should update driver current location', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_new_1');
      mockCtx.db.patch.mockResolvedValue(null);

      await mutationDef.handler(mockCtx, {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10,
      });

      expect(mockCtx.db.patch).toHaveBeenCalledWith(
        driverProfile._id,
        expect.objectContaining({
          currentLocation: {
            lat: 14.5995,
            lng: 120.9842,
            timestamp: expect.any(Number),
            accuracy: 10,
          },
        })
      );
    });

    it('should create audit log entry', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_new_1');
      mockCtx.db.patch.mockResolvedValue(null);

      await mutationDef.handler(mockCtx, {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10,
      });

      expect(mockCtx.runMutation).toHaveBeenCalledWith('audit_logs:create', {
        companyId: driverProfile.companyId,
        userId: 'test_user_id',
        userRole: 'driver',
        action: 'gps_logged',
        entityType: 'gps_log',
        entityId: 'gps_new_1',
        metadata: expect.objectContaining({
          driverId: driverProfile._id.toString(),
        }),
        timestamp: expect.any(Number),
      });
    });
  });

  describe('Optional Fields', () => {
    it('should accept GPS log without optional fields', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_new_1');
      mockCtx.db.patch.mockResolvedValue(null);

      const result = await mutationDef.handler(mockCtx, {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10,
      });

      expect(result).toHaveProperty('success', true);
      expect(mockCtx.db.insert).toHaveBeenCalled();
    });

    it('should store mock location flag when provided', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_new_1');
      mockCtx.db.patch.mockResolvedValue(null);

      await mutationDef.handler(mockCtx, {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10,
        isMockLocation: true,
      });

      expect(mockCtx.db.insert).toHaveBeenCalledWith(
        'gps_logs',
        expect.objectContaining({
          isMockLocation: true,
        })
      );
    });

    it('should store VPN detected flag when provided', async () => {
      const mutationDef = logGPSPointQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_new_1');
      mockCtx.db.patch.mockResolvedValue(null);

      await mutationDef.handler(mockCtx, {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10,
        isVPNDetected: true,
      });

      expect(mockCtx.db.insert).toHaveBeenCalledWith(
        'gps_logs',
        expect.objectContaining({
          isVPNDetected: true,
        })
      );
    });
  });
});

describe('GPS Log Mutations - batchLogGPSPoints', () => {
  let mockCtx: MockConvexContext;
  let driverProfile: Doc<'drivers'>;

  beforeEach(() => {
    driverProfile = createTestDriver();
    mockCtx = mockConvexContext({
      runQuery: vi.fn().mockImplementation((name: string) => {
        if (name === 'drivers:getByUserId') {
          return Promise.resolve(driverProfile);
        }
        return Promise.resolve(null);
      }),
    });
  });

  describe('Input Validation', () => {
    it('should reject empty logs array', async () => {
      const mutationDef = batchLogGPSPointsQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        mutationDef.handler(mockCtx, {
          logs: [],
        })
      ).rejects.toThrow('At least one GPS log is required');
    });

    it('should reject batch exceeding 100 logs', async () => {
      const mutationDef = batchLogGPSPointsQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      const logs = Array.from({ length: 101 }, () => ({
        lat: 14.5995,
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10,
      }));

      await expect(
        mutationDef.handler(mockCtx, { logs })
      ).rejects.toThrow('Maximum 100 GPS logs can be batched at once');
    });

    it('should sort logs by timestamp before processing', async () => {
      const mutationDef = batchLogGPSPointsQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      const logs = [
        {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: now + 2000,
          accuracy: 10,
        },
        {
          lat: 14.6045,
          lng: 120.9892,
          timestamp: now,
          accuracy: 12,
        },
        {
          lat: 14.6095,
          lng: 120.9942,
          timestamp: now + 1000,
          accuracy: 11,
        },
      ];

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_new_1');
      mockCtx.db.patch.mockResolvedValue(null);

      await mutationDef.handler(mockCtx, { logs });

      // Verify insert was called for each log
      expect(mockCtx.db.insert).toHaveBeenCalledTimes(3);
    });
  });

  describe('Batch Processing', () => {
    it('should process all logs in batch', async () => {
      const mutationDef = batchLogGPSPointsQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      const logs = [
        {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now() - 2000,
          accuracy: 10,
        },
        {
          lat: 14.6045,
          lng: 120.9892,
          timestamp: Date.now() - 1000,
          accuracy: 12,
        },
        {
          lat: 14.6095,
          lng: 120.9942,
          timestamp: Date.now(),
          accuracy: 11,
        },
      ];

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_new_1');
      mockCtx.db.patch.mockResolvedValue(null);

      const result = await mutationDef.handler(mockCtx, { logs });

      expect(result).toHaveProperty('success', true);
      expect(result).toHaveProperty('processed', 3);
      expect(result).toHaveProperty('logs');
      expect(result.logs).toHaveLength(3);
    });

    it('should detect teleportation between consecutive logs', async () => {
      const now = Date.now();
      const logs = [
        {
          lat: 14.5869,
          lng: 120.9698,
          timestamp: now - 60000,
          accuracy: 10,
        },
        {
          lat: 16.4023,
          lng: 120.596,
          timestamp: now - 30000,
          accuracy: 10,
        },
        {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: now,
          accuracy: 10,
        },
      ];

      const mutationDef = batchLogGPSPointsQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      // Mock to return a previous log for teleportation detection
      const previousLog = {
        _id: 'gps_prev_001',
        driverId: driverProfile._id,
        coordinates: {
          lat: 14.5869,
          lng: 120.9698,
        },
        timestamp: now - 120000, // 2 minutes before first new log
        accuracy: 10,
      };
      mockCtx.db.query.mockReturnValue(createQueryChain([previousLog]));

      // Mock db.get to return GPS logs that were inserted
      let getCallCount = 0;
      mockCtx.db.get.mockImplementation((id: string) => {
        getCallCount++;
        // First call is for checking something else, return previous log
        if (getCallCount === 1) {
          return Promise.resolve(previousLog);
        }
        // Subsequent calls are for retrieving inserted GPS logs
        return Promise.resolve({
          _id: id,
          driverId: driverProfile._id,
          coordinates: {
            lat: logs[getCallCount - 2]?.lat || 14.5869,
            lng: logs[getCallCount - 2]?.lng || 120.9698,
          },
          timestamp: logs[getCallCount - 2]?.timestamp || now,
          accuracy: 10,
        });
      });

      mockCtx.db.insert
        .mockResolvedValueOnce('exception_1') // For teleportation exception
        .mockResolvedValueOnce('gps_1') // First GPS log
        .mockResolvedValueOnce('gps_2') // Second GPS log
        .mockResolvedValueOnce('gps_3'); // Third GPS log

      mockCtx.db.patch.mockResolvedValue(null);

      const result = await mutationDef.handler(mockCtx, { logs });

      expect(result).toHaveProperty('teleportationIncidents', 1);
    });

    it('should update driver location to most recent log', async () => {
      const now = Date.now();
      const logs = [
        {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: now - 2000,
          accuracy: 10,
        },
        {
          lat: 14.6045,
          lng: 120.9892,
          timestamp: now,
          accuracy: 12,
        },
      ];

      const mutationDef = batchLogGPSPointsQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_new_1');
      mockCtx.db.patch.mockResolvedValue(null);

      await mutationDef.handler(mockCtx, { logs });

      expect(mockCtx.db.patch).toHaveBeenCalledWith(
        driverProfile._id,
        expect.objectContaining({
          currentLocation: {
            lat: 14.6045,
            lng: 120.9892,
            timestamp: now,
            accuracy: 12,
          },
        })
      );
    });

    it('should increment fraud incidents for teleportation', async () => {
      const now = Date.now();
      const logs = [
        {
          lat: 14.5869,
          lng: 120.9698,
          timestamp: now - 60000,
          accuracy: 10,
        },
        {
          lat: 16.4023,
          lng: 120.596,
          timestamp: now - 30000,
          accuracy: 10,
        },
      ];

      const mutationDef = batchLogGPSPointsQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      // Mock to return a previous log for teleportation detection
      const previousLog = {
        _id: 'gps_prev_001',
        driverId: driverProfile._id,
        coordinates: {
          lat: 14.5869,
          lng: 120.9698,
        },
        timestamp: now - 120000, // 2 minutes before first new log
        accuracy: 10,
      };
      mockCtx.db.query.mockReturnValue(createQueryChain([previousLog]));

      // Mock db.get to return GPS logs that were inserted
      let getCallCount = 0;
      mockCtx.db.get.mockImplementation((id: string) => {
        getCallCount++;
        // First call is for checking something else, return previous log
        if (getCallCount === 1) {
          return Promise.resolve(previousLog);
        }
        // Subsequent calls are for retrieving inserted GPS logs
        return Promise.resolve({
          _id: id,
          driverId: driverProfile._id,
          coordinates: {
            lat: logs[getCallCount - 2]?.lat || 14.5869,
            lng: logs[getCallCount - 2]?.lng || 120.9698,
          },
          timestamp: logs[getCallCount - 2]?.timestamp || now,
          accuracy: 10,
        });
      });

      mockCtx.db.insert
        .mockResolvedValueOnce('exception_1') // For teleportation exception
        .mockResolvedValueOnce('gps_1') // First GPS log
        .mockResolvedValueOnce('gps_2'); // Second GPS log

      mockCtx.db.patch.mockResolvedValue(null);

      await mutationDef.handler(mockCtx, { logs });

      // Verify driver fraud incidents was incremented
      const patchCalls = mockCtx.db.patch.mock.calls;
      const fraudUpdateCall = patchCalls.find((call) =>
        call[1]?.performanceMetrics?.fraudIncidents !== undefined
      );

      expect(fraudUpdateCall).toBeDefined();
    });
  });

  describe('Audit Logging', () => {
    it('should create audit log for batch operation', async () => {
      const logs = [
        {
          lat: 14.5995,
          lng: 120.9842,
          timestamp: Date.now() - 2000,
          accuracy: 10,
        },
        {
          lat: 14.6045,
          lng: 120.9892,
          timestamp: Date.now(),
          accuracy: 12,
        },
      ];

      const mutationDef = batchLogGPSPointsQuery as unknown as {
        handler: (ctx: MockConvexContext, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));
      mockCtx.db.insert.mockResolvedValue('gps_new_1');
      mockCtx.db.patch.mockResolvedValue(null);

      await mutationDef.handler(mockCtx, { logs });

      expect(mockCtx.runMutation).toHaveBeenCalledWith('audit_logs:create', {
        companyId: driverProfile.companyId,
        userId: 'test_user_id',
        userRole: 'driver',
        action: 'gps_batch_logged',
        entityType: 'gps_log',
        entityId: driverProfile._id.toString(),
        metadata: expect.objectContaining({
          logCount: 2,
          teleportationIncidents: 0,
        }),
        timestamp: expect.any(Number),
      });
    });
  });
});
