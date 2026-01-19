/**
 * NEXUS Authentication Tests
 *
 * Tests for requireCompanyShipment function
 * Validates shipment access control for different user roles
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

import { mockConvexContext, createTestDriver, createTestShipment } from '../../__tests__/testHelpers';
import type { Id } from '../../_generated/dataModel';
import {
  requireCompanyShipment,
  AuthError,
} from '../../lib/auth';

describe('requireCompanyShipment', () => {
  const companyId = 'comp_test_company' as Id<'companies'>;
  const otherCompanyId = 'comp_other_company' as Id<'companies'>;
  const driverId = 'driver_test_driver' as Id<'drivers'>;
  const otherDriverId = 'driver_other_driver' as Id<'drivers'>;
  const shipmentId = 'ship_test_shipment' as Id<'shipments'>;

  const mockDriver = createTestDriver({
    _id: driverId,
    companyId,
    userId: 'test_user_id',
  });

  const mockShipment = createTestShipment({
    _id: shipmentId,
    companyId,
    driverId,
  });

  const mockShipmentOtherCompany = createTestShipment({
    _id: 'ship_other_company' as Id<'shipments'>,
    companyId: otherCompanyId,
    driverId: otherDriverId,
  });

  const mockShipmentUnassigned = createTestShipment({
    _id: 'ship_unassigned' as Id<'shipments'>,
    companyId,
    driverId: undefined,
  });

  const mockShipmentOtherDriver = createTestShipment({
    _id: 'ship_other_driver' as Id<'shipments'>,
    companyId,
    driverId: otherDriverId,
  });

  const mockOtherDriver = createTestDriver({
    _id: otherDriverId,
    companyId,
    userId: 'other_user_id',
  });

  describe('Manager Access', () => {
    let ctx: ReturnType<typeof mockConvexContext>;

    beforeEach(() => {
      ctx = mockConvexContext();
      // Setup context as manager
      ctx.runQuery.mockImplementation(async (name: string, args: any) => {
        if (name === 'users:getProfile' && args.userId === 'test_user_id') {
          return {
            role: 'manager',
            companyId,
            name: 'Test Manager',
            email: 'manager@test.com',
          };
        }
        if (name === 'shipments:get') {
          if (args.id === shipmentId) {
            return mockShipment;
          }
          if (args.id === 'ship_other_company') {
            return mockShipmentOtherCompany;
          }
          if (args.id === 'ship_unassigned') {
            return mockShipmentUnassigned;
          }
          if (args.id === 'ship_other_driver') {
            return mockShipmentOtherDriver;
          }
        }
        return null;
      });
    });

    it('should allow manager to access their company shipments', async () => {
      const shipment = await requireCompanyShipment(ctx, shipmentId);
      expect(shipment).toBeDefined();
      expect(shipment.companyId).toBe(companyId);
    });

    it('should allow manager to access unassigned shipments in their company', async () => {
      const shipment = await requireCompanyShipment(ctx, 'ship_unassigned');
      expect(shipment).toBeDefined();
      expect(shipment.companyId).toBe(companyId);
      expect(shipment.driverId).toBeUndefined();
    });

    it('should allow manager to access shipments assigned to other drivers in their company', async () => {
      const shipment = await requireCompanyShipment(ctx, 'ship_other_driver');
      expect(shipment).toBeDefined();
      expect(shipment.companyId).toBe(companyId);
      expect(shipment.driverId).toBe(otherDriverId);
    });

    it('should deny manager access to shipments from other companies', async () => {
      await expect(requireCompanyShipment(ctx, 'ship_other_company')).rejects.toThrow(AuthError);
      await expect(requireCompanyShipment(ctx, 'ship_other_company')).rejects.toThrow(
        'Forbidden: Shipment does not belong to your company'
      );
    });
  });

  describe('Driver Access', () => {
    let ctx: ReturnType<typeof mockConvexContext>;

    beforeEach(() => {
      ctx = mockConvexContext();
      // Setup context as driver
      ctx.runQuery.mockImplementation(async (name: string, args: any) => {
        if (name === 'drivers:getByUserId' && args.userId === 'test_user_id') {
          return mockDriver;
        }
        if (name === 'users:getProfile') {
          return null; // No user profile, fallback to driver
        }
        if (name === 'shipments:get') {
          if (args.id === shipmentId) {
            return mockShipment;
          }
          if (args.id === 'ship_other_company') {
            return mockShipmentOtherCompany;
          }
          if (args.id === 'ship_unassigned') {
            return mockShipmentUnassigned;
          }
          if (args.id === 'ship_other_driver') {
            return mockShipmentOtherDriver;
          }
        }
        return null;
      });
    });

    it('should allow driver to access their own assigned shipments', async () => {
      const shipment = await requireCompanyShipment(ctx, shipmentId);
      expect(shipment).toBeDefined();
      expect(shipment.companyId).toBe(companyId);
      expect(shipment.driverId).toBe(driverId);
    });

    it('should allow driver to access unassigned shipments in their company', async () => {
      const shipment = await requireCompanyShipment(ctx, 'ship_unassigned');
      expect(shipment).toBeDefined();
      expect(shipment.companyId).toBe(companyId);
      expect(shipment.driverId).toBeUndefined();
    });

    it('should deny driver access to shipments assigned to other drivers', async () => {
      await expect(requireCompanyShipment(ctx, 'ship_other_driver')).rejects.toThrow(AuthError);
      await expect(requireCompanyShipment(ctx, 'ship_other_driver')).rejects.toThrow(
        'Forbidden: Shipment is not assigned to you'
      );
    });

    it('should deny driver access to shipments from other companies', async () => {
      await expect(requireCompanyShipment(ctx, 'ship_other_company')).rejects.toThrow(AuthError);
      await expect(requireCompanyShipment(ctx, 'ship_other_company')).rejects.toThrow(
        'Forbidden: Shipment does not belong to your company'
      );
    });
  });

  describe('Admin Access', () => {
    let ctx: ReturnType<typeof mockConvexContext>;

    beforeEach(() => {
      ctx = mockConvexContext();
      // Setup context as admin
      ctx.runQuery.mockImplementation(async (name: string, args: any) => {
        if (name === 'users:getProfile' && args.userId === 'test_user_id') {
          return {
            role: 'admin',
            companyId,
            name: 'Test Admin',
            email: 'admin@test.com',
          };
        }
        if (name === 'shipments:get') {
          if (args.id === shipmentId) {
            return mockShipment;
          }
          if (args.id === 'ship_other_company') {
            return mockShipmentOtherCompany;
          }
          if (args.id === 'ship_unassigned') {
            return mockShipmentUnassigned;
          }
          if (args.id === 'ship_other_driver') {
            return mockShipmentOtherDriver;
          }
        }
        return null;
      });
    });

    it('should allow admin to access their company shipments', async () => {
      const shipment = await requireCompanyShipment(ctx, shipmentId);
      expect(shipment).toBeDefined();
      expect(shipment.companyId).toBe(companyId);
    });

    it('should allow admin to access shipments assigned to any driver in their company', async () => {
      const shipment = await requireCompanyShipment(ctx, 'ship_other_driver');
      expect(shipment).toBeDefined();
      expect(shipment.companyId).toBe(companyId);
      expect(shipment.driverId).toBe(otherDriverId);
    });

    it('should deny admin access to shipments from other companies', async () => {
      await expect(requireCompanyShipment(ctx, 'ship_other_company')).rejects.toThrow(AuthError);
      await expect(requireCompanyShipment(ctx, 'ship_other_company')).rejects.toThrow(
        'Forbidden: Shipment does not belong to your company'
      );
    });
  });

  describe('Unauthenticated Access', () => {
    it('should deny access for unauthenticated requests', async () => {
      const ctx = mockConvexContext({
        auth: {
          getUserIdentity: vi.fn().mockResolvedValue(null),
          getToken: vi.fn().mockResolvedValue(null),
        },
      });

      await expect(requireCompanyShipment(ctx, shipmentId)).rejects.toThrow(AuthError);
    });
  });

  describe('Non-existent Shipment', () => {
    it('should throw error when shipment does not exist', async () => {
      const ctx = mockConvexContext();
      ctx.runQuery.mockImplementation(async (name: string) => {
        if (name === 'users:getProfile') {
          return {
            role: 'manager',
            companyId,
            name: 'Test Manager',
            email: 'manager@test.com',
          };
        }
        if (name === 'shipments:get') {
          return null; // Shipment not found
        }
        return null;
      });

      await expect(requireCompanyShipment(ctx, 'ship_nonexistent')).rejects.toThrow(AuthError);
      await expect(requireCompanyShipment(ctx, 'ship_nonexistent')).rejects.toThrow(
        'Shipment not found'
      );
    });
  });

  describe('Edge Cases', () => {
    it('should handle shipment with null driverId for managers', async () => {
      const ctx = mockConvexContext();
      const shipmentWithNullDriver = createTestShipment({
        _id: 'ship_null_driver' as Id<'shipments'>,
        companyId,
        driverId: null as unknown as undefined,
      });

      ctx.runQuery.mockImplementation(async (name: string, args: any) => {
        if (name === 'users:getProfile') {
          return {
            role: 'manager',
            companyId,
            name: 'Test Manager',
            email: 'manager@test.com',
          };
        }
        if (name === 'shipments:get' && args.id === 'ship_null_driver') {
          return shipmentWithNullDriver;
        }
        return null;
      });

      const shipment = await requireCompanyShipment(ctx, 'ship_null_driver');
      expect(shipment).toBeDefined();
      expect(shipment.companyId).toBe(companyId);
    });

    it('should handle driver accessing shipment with null driverId', async () => {
      const ctx = mockConvexContext();
      const shipmentWithNullDriver = createTestShipment({
        _id: 'ship_null_driver' as Id<'shipments'>,
        companyId,
        driverId: null as unknown as undefined,
      });

      ctx.runQuery.mockImplementation(async (name: string, args: any) => {
        if (name === 'drivers:getByUserId' && args.userId === 'test_user_id') {
          return mockDriver;
        }
        if (name === 'users:getProfile') {
          return null;
        }
        if (name === 'shipments:get' && args.id === 'ship_null_driver') {
          return shipmentWithNullDriver;
        }
        return null;
      });

      const shipment = await requireCompanyShipment(ctx, 'ship_null_driver');
      expect(shipment).toBeDefined();
      expect(shipment.companyId).toBe(companyId);
    });
  });
});
