/**
 * GPS Fraud Flagging Mutations - Test Suite
 *
 * Comprehensive tests for fraud detection mutations including mock location
 * detection and VPN detection. Verifies exception creation and audit logging.
 *
 * @module convex/gps_logs/__tests__/fraudMutations.test
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

import markMockLocation from '../markMockLocation';
import markVPNDetected from '../markVPNDetected';

import type { Doc } from '../../_generated/dataModel';
import {
  mockConvexContext,
  createTestDriver,
  createTestGPSLog,
  createTestException,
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

describe('Fraud Mutations - markMockLocation', () => {
  let mockCtx: ReturnType<typeof mockConvexContext>;
  let driverProfile: Doc<'drivers'>;
  let gpsLog: Doc<'gps_logs'>;

  beforeEach(() => {
    driverProfile = createTestDriver();
    gpsLog = createTestGPSLog(driverProfile._id);

    mockCtx = mockConvexContext({
      runQuery: vi.fn().mockImplementation((name: string, args: Record<string, unknown>) => {
        if (name === 'drivers:getByUserId') {
          return Promise.resolve(driverProfile);
        }
        return Promise.resolve(null);
      }),
    });
  });

  describe('Authentication & Authorization', () => {
    it('should require driver, manager, or admin role', async () => {
      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      // Mock auth to return unauthorized user
      mockCtx.auth.getUserIdentity = vi.fn().mockResolvedValue(null);

      await expect(
        mutationDef.handler(mockCtx, {
          gpsLogId: gpsLog._id,
          detectedAt: Date.now(),
        })
      ).rejects.toThrow();
    });

    it('should allow drivers to mark their own GPS logs', async () => {
      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      const result = await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(result).toHaveProperty('success', true);
    });

    it('should forbid drivers from marking other drivers GPS logs', async () => {
      const otherDriver = createTestDriver({
        _id: 'driver_other' as const,
        userId: 'user_other_clerk_id',
      });
      const otherGpsLog = createTestGPSLog(otherDriver._id);

      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValueOnce(otherGpsLog);

      await expect(
        mutationDef.handler(mockCtx, {
          gpsLogId: otherGpsLog._id,
          detectedAt: Date.now(),
        })
      ).rejects.toThrow(/Drivers can only mark their own GPS logs/i);

      expect(mockCtx.db.patch).not.toHaveBeenCalled();
    });

    it('should allow managers to mark any GPS log in their company', async () => {
      // Mock a manager context
      const managerCtx = mockConvexContext({
        auth: {
          getUserIdentity: vi.fn().mockResolvedValue({
            subject: 'user_manager_id',
            tokenIdentifier: 'manager_token',
            name: 'Test Manager',
            email: 'manager@example.com',
          }),
        },
        runQuery: vi.fn().mockImplementation((name: string) => {
          if (name === 'drivers:getByUserId') {
            return Promise.resolve(driverProfile);
          }
          return Promise.resolve({ role: 'manager', companyId: driverProfile.companyId });
        }),
      });

      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      managerCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      managerCtx.db.patch.mockResolvedValue(null);
      managerCtx.db.insert.mockResolvedValue('exception_1');

      const result = await mutationDef.handler(managerCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(result).toHaveProperty('success', true);
    });
  });

  describe('GPS Log Verification', () => {
    it('should throw error if GPS log not found', async () => {
      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValueOnce(null);

      await expect(
        mutationDef.handler(mockCtx, {
          gpsLogId: 'nonexistent_gps_log' as const,
          detectedAt: Date.now(),
        })
      ).rejects.toThrow('GPS log not found');
    });

    it('should update GPS log isMockLocation flag', async () => {
      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.db.patch).toHaveBeenCalledWith(
        gpsLog._id,
        { isMockLocation: true }
      );
    });
  });

  describe('Exception Creation', () => {
    it('should create exception record for mock location', async () => {
      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.db.insert).toHaveBeenCalledWith('exceptions',
        expect.objectContaining({
          companyId: driverProfile.companyId,
          type: 'mock_location',
          severity: 'HIGH',
          resolved: false,
          relatedEntityType: 'driver',
          relatedEntityId: driverProfile._id.toString(),
          detectedByAI: false,
          description: 'Mock location detected on driver device',
        })
      );
    });

    it('should include GPS log ID in exception evidence', async () => {
      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.db.insert).toHaveBeenCalledWith('exceptions',
        expect.objectContaining({
          evidence: expect.objectContaining({
            gpsLogIds: [gpsLog._id],
            metadata: expect.objectContaining({
              detectedAt: expect.any(Number),
              location: gpsLog.coordinates,
              timestamp: gpsLog.timestamp,
            }),
          }),
        })
      );
    });

    it('should include device info in exception evidence when provided', async () => {
      const deviceInfo = {
        mockLocationEnabled: true,
        developerModeEnabled: true,
        allowMockLocation: true,
      };

      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
        deviceInfo,
      });

      expect(mockCtx.db.insert).toHaveBeenCalledWith('exceptions',
        expect.objectContaining({
          evidence: expect.objectContaining({
            metadata: expect.objectContaining({
              deviceInfo,
            }),
          }),
        })
      );
    });
  });

  describe('Driver Performance Update', () => {
    it('should increment driver fraud incidents count', async () => {
      const driverWithFraud = createTestDriver({
        performanceMetrics: {
          completionRate: 0.90,
          avgDeliveryTime: 2000,
          fraudIncidents: 2,
        },
      });

      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverWithFraud);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.db.patch).toHaveBeenCalledWith(
        driverProfile._id,
        expect.objectContaining({
          performanceMetrics: expect.objectContaining({
            fraudIncidents: 3,
          }),
        })
      );
    });

    it('should set fraud incidents to 1 for driver with no prior incidents', async () => {
      const driverWithNoFraud = createTestDriver({
        performanceMetrics: {
          completionRate: 0.95,
          avgDeliveryTime: 1800,
          fraudIncidents: 0,
        },
      });

      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverWithNoFraud);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.db.patch).toHaveBeenCalledWith(
        driverProfile._id,
        expect.objectContaining({
          performanceMetrics: expect.objectContaining({
            fraudIncidents: 1,
          }),
        })
      );
    });

    it('should handle driver with undefined performance metrics', async () => {
      const driverNoMetrics = createTestDriver({
        performanceMetrics: undefined,
      });

      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverNoMetrics);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.db.patch).toHaveBeenCalledWith(
        driverProfile._id,
        expect.objectContaining({
          performanceMetrics: expect.objectContaining({
            fraudIncidents: 1,
          }),
        })
      );
    });
  });

  describe('Audit Logging', () => {
    it('should create audit log entry', async () => {
      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.runMutation).toHaveBeenCalledWith('audit_logs:create', {
        companyId: driverProfile.companyId,
        userId: 'test_user_id',
        userRole: 'driver',
        action: 'gps_marked_mock',
        entityType: 'gps_log',
        entityId: gpsLog._id.toString(),
        metadata: expect.objectContaining({
          driverId: driverProfile._id.toString(),
          detectedAt: expect.any(Number),
        }),
        timestamp: expect.any(Number),
      });
    });

    it('should include exception ID in audit log', async () => {
      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_123');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.runMutation).toHaveBeenCalledWith('audit_logs:create',
        expect.objectContaining({
          metadata: expect.objectContaining({
            exceptionId: 'exception_123',
          }),
        })
      );
    });
  });

  describe('Return Value', () => {
    it('should return success response with exception ID', async () => {
      const mutationDef = markMockLocation as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_test_id');

      const result = await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(result).toEqual({
        success: true,
        exceptionId: 'exception_test_id',
        message: 'GPS log marked as mock location and exception created',
      });
    });
  });
});

describe('Fraud Mutations - markVPNDetected', () => {
  let mockCtx: ReturnType<typeof mockConvexContext>;
  let driverProfile: Doc<'drivers'>;
  let gpsLog: Doc<'gps_logs'>;

  beforeEach(() => {
    driverProfile = createTestDriver();
    gpsLog = createTestGPSLog(driverProfile._id);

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
    it('should require driver, manager, or admin role', async () => {
      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      // Mock auth to return unauthorized user
      mockCtx.auth.getUserIdentity = vi.fn().mockResolvedValue(null);

      await expect(
        mutationDef.handler(mockCtx, {
          gpsLogId: gpsLog._id,
          detectedAt: Date.now(),
        })
      ).rejects.toThrow();
    });

    it('should allow drivers to mark their own GPS logs', async () => {
      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      const result = await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(result).toHaveProperty('success', true);
    });

    it('should forbid drivers from marking other drivers GPS logs', async () => {
      const otherDriver = createTestDriver({
        _id: 'driver_other' as const,
        userId: 'user_other_clerk_id',
      });
      const otherGpsLog = createTestGPSLog(otherDriver._id);

      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValueOnce(otherGpsLog);

      await expect(
        mutationDef.handler(mockCtx, {
          gpsLogId: otherGpsLog._id,
          detectedAt: Date.now(),
        })
      ).rejects.toThrow(/Drivers can only mark their own GPS logs/i);

      expect(mockCtx.db.patch).not.toHaveBeenCalled();
    });
  });

  describe('GPS Log Verification', () => {
    it('should throw error if GPS log not found', async () => {
      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValueOnce(null);

      await expect(
        mutationDef.handler(mockCtx, {
          gpsLogId: 'nonexistent_gps_log' as const,
          detectedAt: Date.now(),
        })
      ).rejects.toThrow('GPS log not found');
    });

    it('should update GPS log isVPNDetected flag', async () => {
      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.db.patch).toHaveBeenCalledWith(
        gpsLog._id,
        { isVPNDetected: true }
      );
    });
  });

  describe('Exception Creation', () => {
    it('should create exception record for VPN detection', async () => {
      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.db.insert).toHaveBeenCalledWith('exceptions',
        expect.objectContaining({
          companyId: driverProfile.companyId,
          type: 'vpn_detected',
          severity: 'HIGH',
          resolved: false,
          relatedEntityType: 'driver',
          relatedEntityId: driverProfile._id.toString(),
          detectedByAI: false,
          description: 'VPN or proxy detected on driver device',
        })
      );
    });

    it('should include VPN info in exception evidence when provided', async () => {
      const vpnInfo = {
        isActive: true,
        type: 'OpenVPN',
        serverLocation: 'Singapore',
        tunnelType: 'UDP',
      };

      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
        vpnInfo,
      });

      expect(mockCtx.db.insert).toHaveBeenCalledWith('exceptions',
        expect.objectContaining({
          evidence: expect.objectContaining({
            metadata: expect.objectContaining({
              vpnInfo,
            }),
          }),
        })
      );
    });

    it('should include location and timestamp in exception evidence', async () => {
      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.db.insert).toHaveBeenCalledWith('exceptions',
        expect.objectContaining({
          evidence: expect.objectContaining({
            gpsLogIds: [gpsLog._id],
            metadata: expect.objectContaining({
              detectedAt: expect.any(Number),
              location: gpsLog.coordinates,
              timestamp: gpsLog.timestamp,
            }),
          }),
        })
      );
    });
  });

  describe('Driver Performance Update', () => {
    it('should increment driver fraud incidents count', async () => {
      const driverWithFraud = createTestDriver({
        performanceMetrics: {
          completionRate: 0.90,
          avgDeliveryTime: 2000,
          fraudIncidents: 3,
        },
      });

      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverWithFraud);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.db.patch).toHaveBeenCalledWith(
        driverProfile._id,
        expect.objectContaining({
          performanceMetrics: expect.objectContaining({
            fraudIncidents: 4,
          }),
        })
      );
    });
  });

  describe('Audit Logging', () => {
    it('should create audit log entry', async () => {
      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(mockCtx.runMutation).toHaveBeenCalledWith('audit_logs:create', {
        companyId: driverProfile.companyId,
        userId: 'test_user_id',
        userRole: 'driver',
        action: 'gps_marked_vpn',
        entityType: 'gps_log',
        entityId: gpsLog._id.toString(),
        metadata: expect.objectContaining({
          driverId: driverProfile._id.toString(),
          detectedAt: expect.any(Number),
        }),
        timestamp: expect.any(Number),
      });
    });

    it('should include VPN info in audit log metadata when provided', async () => {
      const vpnInfo = {
        isActive: true,
        type: 'WireGuard',
        serverLocation: 'Japan',
      };

      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_1');

      await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
        vpnInfo,
      });

      expect(mockCtx.runMutation).toHaveBeenCalledWith('audit_logs:create',
        expect.objectContaining({
          metadata: expect.objectContaining({
            vpnInfo,
          }),
        })
      );
    });
  });

  describe('Return Value', () => {
    it('should return success response with exception ID', async () => {
      const mutationDef = markVPNDetected as unknown as {
        handler: (ctx: ReturnType<typeof mockConvexContext>, args: Record<string, unknown>) => Promise<unknown>;
      };

      mockCtx.db.get
        .mockResolvedValueOnce(gpsLog)
        .mockResolvedValueOnce(driverProfile);
      mockCtx.db.patch.mockResolvedValue(null);
      mockCtx.db.insert.mockResolvedValue('exception_vpn_123');

      const result = await mutationDef.handler(mockCtx, {
        gpsLogId: gpsLog._id,
        detectedAt: Date.now(),
      });

      expect(result).toEqual({
        success: true,
        exceptionId: 'exception_vpn_123',
        message: 'GPS log marked as VPN detected and exception created',
      });
    });
  });
});
