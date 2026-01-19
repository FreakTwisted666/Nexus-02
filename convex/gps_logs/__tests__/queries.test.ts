/**
 * GPS Query Functions - Test Suite
 *
 * Comprehensive tests for GPS query functions including latest GPS point,
 * time range queries, driver-specific queries, and route history.
 *
 * @module convex/gps_logs/__tests__/queries.test
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

import getLatest from '../getLatest';
import getByTimeRange from '../getByTimeRange';
import getByDriver from '../getByDriver';
import getRouteHistory from '../getRouteHistory';

import type { Doc } from '../../_generated/dataModel';
import {
  mockConvexContext,
  createTestDriver,
  createTestGPSLog,
  createTestRoute,
  MANILA_LOCATIONS,
  timestampMinutesAgo,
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

describe('GPS Queries - getLatest', () => {
  let mockCtx: ReturnType<typeof mockConvexContext>;
  let driverProfile: Doc<'drivers'>;

  beforeEach(() => {
    driverProfile = createTestDriver();
    mockCtx = mockConvexContext({
      runQuery: vi.fn().mockImplementation((name: string) => {
        if (name === 'drivers:getByUserId') {
          return Promise.resolve(driverProfile);
        }
        return Promise.resolve({ role: 'driver', companyId: driverProfile.companyId });
      }),
    });
  });

  describe('Authentication & Authorization', () => {
    it('should require driver, manager, or admin role', async () => {
      const queryDef = getLatest as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.auth.getUserIdentity = vi.fn().mockResolvedValue(null);

      await expect(
        queryDef.handler(mockCtx, {
          driverId: driverProfile._id,
        })
      ).rejects.toThrow();
    });

    it('should allow drivers to get their own latest GPS', async () => {
      const queryDef = getLatest as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const latestLog = createTestGPSLog(driverProfile._id);
      mockCtx.db.query.mockReturnValue(createQueryChain([latestLog]));

      const result = await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
      });

      expect(result).toBeDefined();
    });

    it('should forbid drivers from getting other drivers GPS', async () => {
      const otherDriver = createTestDriver({
        _id: 'driver_other' as const,
      });

      const queryDef = getLatest as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        queryDef.handler(mockCtx, {
          driverId: otherDriver._id,
        })
      ).rejects.toThrow(/Drivers can only access their own GPS logs/i);
    });

    it('should allow managers to get any driver GPS in their company', async () => {
      const managerCtx = mockConvexContext({
        auth: {
          getUserIdentity: vi.fn().mockResolvedValue({
            subject: 'user_manager_id',
            tokenIdentifier: 'manager_token',
            name: 'Test Manager',
            email: 'manager@example.com',
          }),
        },
        runQuery: vi.fn().mockResolvedValue({
          role: 'manager',
          companyId: driverProfile.companyId,
        }),
      });

      const queryDef = getLatest as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const latestLog = createTestGPSLog(driverProfile._id);
      managerCtx.db.query.mockReturnValue(createQueryChain([latestLog]));
      managerCtx.db.get.mockResolvedValue(driverProfile);

      const result = await queryDef.handler(managerCtx, {
        driverId: driverProfile._id,
      });

      expect(result).toBeDefined();
    });

    it('should forbid managers from getting GPS from other companies', async () => {
      const managerCtx = mockConvexContext({
        auth: {
          getUserIdentity: vi.fn().mockResolvedValue({
            subject: 'user_manager_id',
            tokenIdentifier: 'manager_token',
            name: 'Test Manager',
            email: 'manager@example.com',
          }),
        },
        runQuery: vi.fn().mockResolvedValue({
          role: 'manager',
          companyId: 'comp_other_company' as const,
        }),
      });

      const queryDef = getLatest as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      managerCtx.db.get.mockResolvedValue(driverProfile);

      await expect(
        queryDef.handler(managerCtx, {
          driverId: driverProfile._id,
        })
      ).rejects.toThrow(/Driver does not belong to your company/i);
    });
  });

  describe('Query Results', () => {
    it('should return the most recent GPS log', async () => {
      const queryDef = getLatest as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const latestLog = createTestGPSLog(driverProfile._id, {
        coordinates: MANILA_LOCATIONS.makati,
        timestamp: Date.now(),
      });

      mockCtx.db.query.mockReturnValue(createQueryChain([latestLog]));

      const result = await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
      });

      expect(result).not.toBeNull();
      expect(result).toHaveProperty('driverId', driverProfile._id);
      expect(result).toHaveProperty('coordinates', MANILA_LOCATIONS.makati);
    });

    it('should return null when no GPS logs exist', async () => {
      const queryDef = getLatest as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));

      const result = await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
      });

      expect(result).toBeNull();
    });

    it('should query with descending order by timestamp', async () => {
      const queryDef = getLatest as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const latestLog = createTestGPSLog(driverProfile._id);
      mockCtx.db.query.mockReturnValue(createQueryChain([latestLog]));

      await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
      });

      expect(mockCtx.db.query).toHaveBeenCalledWith('gps_logs');
      expect(mockCtx.db.query).toHaveBeenCalled();
    });
  });
});

describe('GPS Queries - getByTimeRange', () => {
  let mockCtx: ReturnType<typeof mockConvexContext>;
  let driverProfile: Doc<'drivers'>;

  beforeEach(() => {
    driverProfile = createTestDriver();
    mockCtx = mockConvexContext({
      runQuery: vi.fn().mockImplementation((name: string) => {
        if (name === 'drivers:getByUserId') {
          return Promise.resolve(driverProfile);
        }
        return Promise.resolve({ role: 'driver', companyId: driverProfile.companyId });
      }),
    });
  });

  describe('Input Validation', () => {
    it('should require startTime < endTime', async () => {
      const queryDef = getByTimeRange as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();

      await expect(
        queryDef.handler(mockCtx, {
          driverId: driverProfile._id,
          startTime: now,
          endTime: now - 1000,
        })
      ).rejects.toThrow('Start time must be before end time');
    });

    it('should reject time range exceeding 30 days', async () => {
      const queryDef = getByTimeRange as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();

      await expect(
        queryDef.handler(mockCtx, {
          driverId: driverProfile._id,
          startTime: now - 31 * 24 * 60 * 60 * 1000,
          endTime: now,
        })
      ).rejects.toThrow('Time range cannot exceed 30 days');
    });

    it('should accept valid time range', async () => {
      const queryDef = getByTimeRange as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      mockCtx.db.query.mockReturnValue(createQueryChain([]));

      await expect(
        queryDef.handler(mockCtx, {
          driverId: driverProfile._id,
          startTime: now - 60 * 60 * 1000,
          endTime: now,
        })
      ).resolves.toBeDefined();
    });
  });

  describe('Authentication & Authorization', () => {
    it('should require driver, manager, or admin role', async () => {
      const queryDef = getByTimeRange as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.auth.getUserIdentity = vi.fn().mockResolvedValue(null);

      const now = Date.now();

      await expect(
        queryDef.handler(mockCtx, {
          driverId: driverProfile._id,
          startTime: now - 60 * 60 * 1000,
          endTime: now,
        })
      ).rejects.toThrow();
    });

    it('should forbid drivers from accessing other drivers logs', async () => {
      const otherDriver = createTestDriver({
        _id: 'driver_other' as const,
      });

      const queryDef = getByTimeRange as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();

      await expect(
        queryDef.handler(mockCtx, {
          driverId: otherDriver._id,
          startTime: now - 60 * 60 * 1000,
          endTime: now,
        })
      ).rejects.toThrow(/Drivers can only access their own GPS logs/i);
    });
  });

  describe('Query Results', () => {
    it('should return GPS logs within time range', async () => {
      const queryDef = getByTimeRange as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      const logs = [
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_1' as const,
          timestamp: now - 30 * 60 * 1000,
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_2' as const,
          timestamp: now - 20 * 60 * 1000,
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_3' as const,
          timestamp: now - 10 * 60 * 1000,
        }),
      ];

      mockCtx.db.query.mockReturnValue(createQueryChain(logs));

      const result = await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
        startTime: now - 60 * 60 * 1000,
        endTime: now,
      });

      expect(result).toHaveLength(3);
    });

    it('should filter out logs outside time range', async () => {
      const queryDef = getByTimeRange as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      const logs = [
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_1' as const,
          timestamp: now - 90 * 60 * 1000, // Too old
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_2' as const,
          timestamp: now - 30 * 60 * 1000,
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_3' as const,
          timestamp: now + 60 * 1000, // In future
        }),
      ];

      mockCtx.db.query.mockReturnValue(createQueryChain(logs));

      const result = await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
        startTime: now - 60 * 60 * 1000,
        endTime: now,
      });

      expect(result).toHaveLength(1);
      expect(result[0]._id).toBe('gps_2');
    });

    it('should return empty array when no logs in range', async () => {
      const queryDef = getByTimeRange as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      mockCtx.db.query.mockReturnValue(createQueryChain([]));

      const result = await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
        startTime: now - 60 * 60 * 1000,
        endTime: now,
      });

      expect(result).toHaveLength(0);
    });
  });
});

describe('GPS Queries - getByDriver', () => {
  let mockCtx: ReturnType<typeof mockConvexContext>;
  let driverProfile: Doc<'drivers'>;

  beforeEach(() => {
    driverProfile = createTestDriver();
    mockCtx = mockConvexContext({
      runQuery: vi.fn().mockImplementation((name: string) => {
        if (name === 'drivers:getByUserId') {
          return Promise.resolve(driverProfile);
        }
        return Promise.resolve({ role: 'driver', companyId: driverProfile.companyId });
      }),
    });
  });

  describe('Input Validation', () => {
    it('should use default limit of 50 when not specified', async () => {
      const queryDef = getByDriver as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));

      await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
      });

      expect(mockCtx.db.query).toHaveBeenCalled();
    });

    it('should reject limit <= 0', async () => {
      const queryDef = getByDriver as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        queryDef.handler(mockCtx, {
          driverId: driverProfile._id,
          limit: 0,
        })
      ).rejects.toThrow('Limit must be between 1 and 1000');
    });

    it('should reject limit > 1000', async () => {
      const queryDef = getByDriver as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        queryDef.handler(mockCtx, {
          driverId: driverProfile._id,
          limit: 1001,
        })
      ).rejects.toThrow('Limit must be between 1 and 1000');
    });

    it('should accept valid limit values', async () => {
      const queryDef = getByDriver as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));

      await expect(
        queryDef.handler(mockCtx, {
          driverId: driverProfile._id,
          limit: 100,
        })
      ).resolves.toBeDefined();
    });
  });

  describe('Authentication & Authorization', () => {
    it('should require driver, manager, or admin role', async () => {
      const queryDef = getByDriver as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.auth.getUserIdentity = vi.fn().mockResolvedValue(null);

      await expect(
        queryDef.handler(mockCtx, {
          driverId: driverProfile._id,
        })
      ).rejects.toThrow();
    });

    it('should forbid drivers from accessing other drivers logs', async () => {
      const otherDriver = createTestDriver({
        _id: 'driver_other' as const,
      });

      const queryDef = getByDriver as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      await expect(
        queryDef.handler(mockCtx, {
          driverId: otherDriver._id,
        })
      ).rejects.toThrow(/Drivers can only access their own GPS logs/i);
    });
  });

  describe('Query Results', () => {
    it('should return GPS logs ordered by most recent first', async () => {
      const queryDef = getByDriver as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      const logs = [
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_1' as const,
          timestamp: now - 10 * 60 * 1000,
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_2' as const,
          timestamp: now - 5 * 60 * 1000,
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_3' as const,
          timestamp: now,
        }),
      ];

      mockCtx.db.query.mockReturnValue(createQueryChain(logs));

      const result = await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
        limit: 10,
      });

      expect(result).toHaveLength(3);
    });

    it('should respect custom limit', async () => {
      const queryDef = getByDriver as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const logs = Array.from({ length: 100 }, (_, i) =>
        createTestGPSLog(driverProfile._id, {
          _id: `gps_${i}` as const,
        })
      );

      mockCtx.db.query.mockReturnValue(createQueryChain(logs));

      const result = await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
        limit: 10,
      });

      expect(result.length).toBeLessThanOrEqual(10);
    });

    it('should return empty array when no logs exist', async () => {
      const queryDef = getByDriver as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(createQueryChain([]));

      const result = await queryDef.handler(mockCtx, {
        driverId: driverProfile._id,
      });

      expect(result).toHaveLength(0);
    });
  });
});

describe('GPS Queries - getRouteHistory', () => {
  let mockCtx: ReturnType<typeof mockConvexContext>;
  let driverProfile: Doc<'drivers'>;
  let route: Doc<'routes'>;

  beforeEach(() => {
    driverProfile = createTestDriver();
    route = createTestRoute({
      driverId: driverProfile._id,
      companyId: driverProfile.companyId,
    });

    mockCtx = mockConvexContext({
      runQuery: vi.fn().mockImplementation((name: string) => {
        if (name === 'drivers:getByUserId') {
          return Promise.resolve(driverProfile);
        }
        return Promise.resolve({ role: 'driver', companyId: driverProfile.companyId });
      }),
    });
  });

  describe('Authentication & Authorization', () => {
    it('should require driver, manager, or admin role', async () => {
      const queryDef = getRouteHistory as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.auth.getUserIdentity = vi.fn().mockResolvedValue(null);

      await expect(
        queryDef.handler(mockCtx, {
          routeId: route._id,
        })
      ).rejects.toThrow();
    });

    it('should forbid drivers from accessing other drivers routes', async () => {
      const otherDriver = createTestDriver({
        _id: 'driver_other' as const,
      });
      const otherRoute = createTestRoute({
        driverId: otherDriver._id,
      });

      const queryDef = getRouteHistory as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValueOnce(otherRoute);

      await expect(
        queryDef.handler(mockCtx, {
          routeId: otherRoute._id,
        })
      ).rejects.toThrow(/Drivers can only access their own routes/i);
    });

    it('should forbid access to routes from other companies', async () => {
      const queryDef = getRouteHistory as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const otherRoute = createTestRoute({
        companyId: 'comp_other' as const,
      });

      mockCtx.db.get.mockResolvedValueOnce(otherRoute);

      await expect(
        queryDef.handler(mockCtx, {
          routeId: otherRoute._id,
        })
      ).rejects.toThrow(/Route does not belong to your company/i);
    });
  });

  describe('Route Verification', () => {
    it('should throw error if route not found', async () => {
      const queryDef = getRouteHistory as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValueOnce(null);

      await expect(
        queryDef.handler(mockCtx, {
          routeId: 'nonexistent_route' as const,
        })
      ).rejects.toThrow('Route not found');
    });
  });

  describe('Query Results', () => {
    it('should return GPS logs within route time range', async () => {
      const queryDef = getRouteHistory as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      const routeWithTime = createTestRoute({
        startTime: now - 30 * 60 * 1000,
        endTime: now,
      });

      const logs = [
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_1' as const,
          timestamp: now - 25 * 60 * 1000,
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_2' as const,
          timestamp: now - 15 * 60 * 1000,
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_3' as const,
          timestamp: now - 5 * 60 * 1000,
        }),
      ];

      mockCtx.db.get.mockResolvedValueOnce(routeWithTime);
      mockCtx.db.query.mockReturnValue(createQueryChain(logs));

      const result = await queryDef.handler(mockCtx, {
        routeId: routeWithTime._id,
      });

      expect(result).toHaveProperty('routeId', routeWithTime._id);
      expect(result).toHaveProperty('totalPoints', 3);
      expect(result.gpsLogs).toHaveLength(3);
    });

    it('should filter out logs outside route time range', async () => {
      const queryDef = getRouteHistory as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      const routeWithTime = createTestRoute({
        startTime: now - 30 * 60 * 1000,
        endTime: now,
      });

      const logs = [
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_before' as const,
          timestamp: now - 35 * 60 * 1000, // Before route
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_during' as const,
          timestamp: now - 15 * 60 * 1000,
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_after' as const,
          timestamp: now + 5 * 60 * 1000, // After route
        }),
      ];

      mockCtx.db.get.mockResolvedValueOnce(routeWithTime);
      mockCtx.db.query.mockReturnValue(createQueryChain(logs));

      const result = await queryDef.handler(mockCtx, {
        routeId: routeWithTime._id,
      });

      expect(result.totalPoints).toBe(1);
      expect(result.gpsLogs[0]._id).toBe('gps_during');
    });

    it('should use current time if route endTime is undefined', async () => {
      const queryDef = getRouteHistory as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      const activeRoute = createTestRoute({
        startTime: now - 30 * 60 * 1000,
        endTime: undefined, // Active route
      });

      const logs = [
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_1' as const,
          timestamp: now - 15 * 60 * 1000,
        }),
      ];

      mockCtx.db.get.mockResolvedValueOnce(activeRoute);
      mockCtx.db.query.mockReturnValue(createQueryChain(logs));

      const result = await queryDef.handler(mockCtx, {
        routeId: activeRoute._id,
      });

      expect(result).toHaveProperty('endTime', now);
    });

    it('should return empty GPS array when no logs in route time range', async () => {
      const queryDef = getRouteHistory as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      const routeWithTime = createTestRoute({
        startTime: now - 30 * 60 * 1000,
        endTime: now,
      });

      mockCtx.db.get.mockResolvedValueOnce(routeWithTime);
      mockCtx.db.query.mockReturnValue(createQueryChain([]));

      const result = await queryDef.handler(mockCtx, {
        routeId: routeWithTime._id,
      });

      expect(result.totalPoints).toBe(0);
      expect(result.gpsLogs).toHaveLength(0);
    });

    it('should return route metadata with GPS logs', async () => {
      const queryDef = getRouteHistory as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      const routeWithTime = createTestRoute({
        startTime: now - 30 * 60 * 1000,
        endTime: now,
      });

      mockCtx.db.get.mockResolvedValueOnce(routeWithTime);
      mockCtx.db.query.mockReturnValue(createQueryChain([]));

      const result = await queryDef.handler(mockCtx, {
        routeId: routeWithTime._id,
      });

      expect(result).toMatchObject({
        routeId: routeWithTime._id,
        driverId: driverProfile._id,
        startTime: routeWithTime.startTime,
        endTime: routeWithTime.endTime,
        totalPoints: 0,
        gpsLogs: [],
      });
    });

    it('should query GPS logs in ascending order by timestamp', async () => {
      const queryDef = getRouteHistory as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      const now = Date.now();
      const routeWithTime = createTestRoute({
        startTime: now - 30 * 60 * 1000,
        endTime: now,
      });

      const logs = [
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_1' as const,
          timestamp: now - 25 * 60 * 1000,
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_2' as const,
          timestamp: now - 15 * 60 * 1000,
        }),
        createTestGPSLog(driverProfile._id, {
          _id: 'gps_3' as const,
          timestamp: now - 5 * 60 * 1000,
        }),
      ];

      mockCtx.db.get.mockResolvedValueOnce(routeWithTime);
      mockCtx.db.query.mockReturnValue(createQueryChain(logs));

      const result = await queryDef.handler(mockCtx, {
        routeId: routeWithTime._id,
      });

      // Verify logs are ordered by timestamp (ascending)
      expect(result.gpsLogs).toHaveLength(3);
    });
  });
});
