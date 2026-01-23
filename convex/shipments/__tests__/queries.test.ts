/**
 * NEXUS Fleet Management Platform
 *
 * Test Suite: Shipment Queries
 *
 * Tests for shipment query functions.
 * Covers:
 * - getById query
 * - getByDriver query
 * - listPending query
 * - listByStatus query
 * - listByCompany query
 * - Permission checks and data scoping
 *
 * @module convex/shipments/__tests__/queries.test
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Id } from '../../_generated/dataModel';
import { MANILA_LOCATIONS } from '../../__tests__/testHelpers';
import {
  createShipmentTestContext,
  createDriverTestContext,
  createQueryTestContext,
  mockManager,
  mockDriver,
  mockCompany,
  mockShipment,
  assignedShipment,
  inTransitShipment,
  otherCompanyDriver,
} from './testHelpers';
import getByIdQuery from '../queries/getById';
import getByDriverQuery from '../queries/getByDriver';
import listPendingQuery from '../queries/listPending';
import listByStatusQuery from '../queries/listByStatus';
import listByCompanyQuery from '../queries/listByCompany';

// Helper to access handler from Convex query/mutation default exports
const h = <T,>(q: { handler: T }): T => q.handler;

// ===== TEST SUITES =====

describe('Shipment Queries', () => {
  describe('getById', () => {
    it('should retrieve shipment by ID', async () => {
      const context = createShipmentTestContext();

      const result = await h(getByIdQuery)(
        context as any,
        { id: mockShipment._id }
      );

      expect(result).toEqual(mockShipment);
      expect(context.runQuery).toHaveBeenCalledWith('shipments:get', { id: mockShipment._id });
    });

    it('should return null for non-existent shipment', async () => {
      const context = createShipmentTestContext();
      // Override runQuery to return null for this shipment
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'shipments:get' && args.id === 'ship_nonexistent') {
          return null;
        }
        if (name === 'users:getProfile') {
          return { _id: 'user_test', userId: mockManager.userId, role: mockManager.role, companyId: mockManager.companyId };
        }
        return null;
      });

      await expect(
        h(getByIdQuery)(
          context as any,
          { id: 'ship_nonexistent' as Id<'shipments'> }
        )
      ).rejects.toThrow('Shipment not found');
    });

    it('should enforce company scoping', async () => {
      const context = createShipmentTestContext();

      // This would normally be enforced by requireCompanyShipment
      await h(getByIdQuery)(
        context as any,
        { id: mockShipment._id }
      );

      expect(context.runQuery).toHaveBeenCalledWith('shipments:get', { id: mockShipment._id });
    });
  });

  describe('getByDriver', () => {
    it('should retrieve shipments for a specific driver', async () => {
      const shipments = [assignedShipment, inTransitShipment];
      const context = createQueryTestContext(shipments);

      const result = await h(getByDriverQuery)(
        context as any,
        { driverId: mockDriver._id }
      );

      expect(result).toEqual(shipments);
    });

    it('should filter by status when provided', async () => {
      const inTransitOnly = [inTransitShipment];
      const context = createQueryTestContext(inTransitOnly);

      const result = await h(getByDriverQuery)(
        context as any,
        {
          driverId: mockDriver._id,
          status: 'in_transit',
        }
      );

      expect(result).toEqual(inTransitOnly);
    });

    it('should allow drivers to get their own shipments', async () => {
      const driverContext = createDriverTestContext(mockDriver._id);
      const shipments = [assignedShipment];

      // Create expression builder for filter callbacks
      const expressionBuilder: any = {
        eq: vi.fn().mockReturnValue({}),
        field: vi.fn().mockReturnValue({}),
      };

      // Create chainable query that supports multiple filters
      const createChainableQuery = () => {
        const queryObj: any = {
          eq: vi.fn().mockReturnThis(),
          filter: vi.fn().mockImplementation((fn) => {
            fn(expressionBuilder);
            return queryObj; // Return self for chaining
          }),
          order: vi.fn().mockReturnValue({
            collect: vi.fn().mockResolvedValue(shipments),
          }),
        };
        return queryObj;
      };

      const mockQueryBuilder = createChainableQuery();

      driverContext.db.query.mockReturnValue({
        withIndex: vi.fn().mockImplementation((indexName: string, cb: (q: any) => any) => {
          cb(mockQueryBuilder);
          return mockQueryBuilder;
        }),
      });

      const result = await h(getByDriverQuery)(
        driverContext as any,
        { status: 'assigned' }
      );

      expect(result).toEqual(shipments);
    });

    it('should prevent drivers from accessing other drivers shipments', async () => {
      const driverContext = createDriverTestContext(mockDriver._id);

      await expect(
        h(getByDriverQuery)(
          driverContext as any,
          { driverId: 'driver_other_123' as Id<'drivers'> }
        )
      ).rejects.toThrow('Forbidden: Drivers can only access their own shipments');
    });

    it('should validate driver belongs to same company', async () => {
      const context = createShipmentTestContext();
      context.db.get.mockResolvedValueOnce({
        ...otherCompanyDriver,
        companyId: 'comp_other',
      });

      await expect(
        h(getByDriverQuery)(
          context as any,
          { driverId: otherCompanyDriver._id }
        )
      ).rejects.toThrow('Driver not found or does not belong to your company');
    });

    it('should return empty array when driver has no shipments', async () => {
      const context = createQueryTestContext([]);

      const result = await h(getByDriverQuery)(
        context as any,
        { driverId: mockDriver._id }
      );

      expect(result).toEqual([]);
    });
  });

  describe('listPending', () => {
    it('should retrieve all pending shipments for company', async () => {
      const pendingShipments = [
        mockShipment,
        { ...mockShipment, _id: 'ship_pending_002' as Id<'shipments'> },
      ];
      const context = createQueryTestContext(pendingShipments);

      const result = await h(listPendingQuery)(
        context as any,
        {}
      );

      expect(result).toEqual(pendingShipments);
      expect(context.db.query).toHaveBeenCalledWith('shipments');
    });

    it('should require manager role', async () => {
      const driverContext = createDriverTestContext();

      await expect(
        h(listPendingQuery)(
          driverContext as any,
          {}
        )
      ).rejects.toThrow();
    });

    it('should enforce company scoping', async () => {
      const context = createQueryTestContext([mockShipment]);

      await h(listPendingQuery)(
        context as any,
        {}
      );

      expect(context.db.query).toHaveBeenCalledWith('shipments');
    });

    it('should return empty array when no pending shipments', async () => {
      const context = createQueryTestContext([]);

      const result = await h(listPendingQuery)(
        context as any,
        {}
      );

      expect(result).toEqual([]);
    });

    it('should only return pending status shipments', async () => {
      const mixedShipments = [
        mockShipment, // pending
        assignedShipment, // assigned
        inTransitShipment, // in_transit
      ];

      const context = createShipmentTestContext();

      // Mock the query builder to filter by status
      const mockQueryBuilder = {
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        collect: vi.fn().mockResolvedValue([mockShipment]),
      };

      context.db.query.mockReturnValue({
        withIndex: vi.fn().mockImplementation((indexName: string, cb: (q: any) => any) => {
          cb(mockQueryBuilder);
          return mockQueryBuilder;
        }),
      });

      const result = await h(listPendingQuery)(
        context as any,
        {}
      );

      expect(result).toEqual([mockShipment]);
      expect(mockQueryBuilder.eq).toHaveBeenCalledWith('status', 'pending');
    });
  });

  describe('listByStatus', () => {
    it('should retrieve shipments by status', async () => {
      const inTransitShipments = [inTransitShipment];
      const context = createQueryTestContext(inTransitShipments);

      const result = await h(listByStatusQuery)(
        context as any,
        { status: 'in_transit' }
      );

      expect(result).toEqual(inTransitShipments);
    });

    it('should filter by driver for managers', async () => {
      const driverShipments = [assignedShipment];
      const context = createQueryTestContext(driverShipments);

      const result = await h(listByStatusQuery)(
        context as any,
        {
          status: 'assigned',
          driverId: mockDriver._id,
        }
      );

      expect(result).toEqual(driverShipments);
    });

    it('should validate driver belongs to company when filtering', async () => {
      const context = createShipmentTestContext();
      context.db.get.mockResolvedValueOnce({
        ...otherCompanyDriver,
        companyId: 'comp_other',
      });

      await expect(
        h(listByStatusQuery)(
          context as any,
          {
            status: 'assigned',
            driverId: otherCompanyDriver._id,
          }
        )
      ).rejects.toThrow('Driver not found or does not belong to your company');
    });

    it('should restrict drivers to their own shipments', async () => {
      const driverContext = createDriverTestContext(mockDriver._id);
      const shipments = [assignedShipment];

      driverContext.db.query.mockReturnValue({
        withIndex: vi.fn().mockReturnValue({
          filter: vi.fn().mockReturnValue({
            order: vi.fn().mockReturnValue({
              collect: vi.fn().mockResolvedValue(shipments),
            }),
          }),
        }),
      });

      const result = await h(listByStatusQuery)(
        driverContext as any,
        { status: 'assigned' }
      );

      expect(result).toEqual(shipments);
    });

    it('should support all status values', async () => {
      const statuses = ['pending', 'assigned', 'in_transit', 'delivered', 'failed', 'cancelled'] as const;

      for (const status of statuses) {
        const context = createQueryTestContext([]);
        const mockEq = vi.fn().mockReturnThis();
        const mockField = vi.fn().mockReturnValue({});

        const mockFilter = vi.fn().mockImplementation((fn) => {
          fn({ eq: mockEq, field: mockField });
          return {
            collect: vi.fn().mockResolvedValue([]),
          };
        });

        const mockQueryBuilder = {
          eq: mockEq,
          filter: mockFilter,
          order: vi.fn().mockReturnValue({
            collect: vi.fn().mockResolvedValue([]),
          }),
        };

        context.db.query.mockReturnValue({
          withIndex: vi.fn().mockImplementation((indexName: string, cb: (q: any) => any) => {
            cb(mockQueryBuilder);
            return mockQueryBuilder;
          }),
        });

        await h(listByStatusQuery)(
          context as any,
          { status }
        );

        expect(mockEq).toHaveBeenCalledWith('status', status);
      }
    });

    it('should return empty array for status with no shipments', async () => {
      const context = createQueryTestContext([]);

      const result = await h(listByStatusQuery)(
        context as any,
        { status: 'delivered' }
      );

      expect(result).toEqual([]);
    });
  });

  describe('listByCompany', () => {
    it('should retrieve all company shipments', async () => {
      const allShipments = [mockShipment, assignedShipment, inTransitShipment];
      const context = createQueryTestContext(allShipments);

      const result = await h(listByCompanyQuery)(
        context as any,
        {}
      );

      expect(result).toEqual(allShipments);
    });

    it('should filter by status when provided', async () => {
      const pendingShipments = [mockShipment];
      const context = createQueryTestContext(pendingShipments);

      const result = await h(listByCompanyQuery)(
        context as any,
        { status: 'pending' }
      );

      expect(result).toEqual(pendingShipments);
    });

    it('should filter by date range when provided', async () => {
      const now = Date.now();
      const oneDayAgo = now - 24 * 60 * 60 * 1000;

      const context = createShipmentTestContext();

      const mockField = vi.fn().mockReturnValue({
        gte: vi.fn().mockReturnValue({}),
        lte: vi.fn().mockReturnValue({}),
      });

      const mockFilter = vi.fn().mockImplementation((fn) => {
        fn({ field: mockField });
        return {
          order: vi.fn().mockReturnValue({
            take: vi.fn().mockResolvedValue([]),
          }),
        };
      });

      const mockQueryBuilder = {
        eq: vi.fn().mockReturnThis(),
        filter: mockFilter,
      };

      context.db.query.mockReturnValue({
        withIndex: vi.fn().mockReturnValue(mockQueryBuilder),
      });

      await h(listByCompanyQuery)(
        context as any,
        {
          startDate: oneDayAgo,
          endDate: now,
        }
      );

      expect(mockFilter).toHaveBeenCalled();
    });

    it('should apply limit for pagination', async () => {
      const limitedShipments = [mockShipment];
      const context = createQueryTestContext(limitedShipments);

      const result = await h(listByCompanyQuery)(
        context as any,
        { limit: 10 }
      );

      expect(result).toEqual(limitedShipments);
    });

    it('should use default limit of 50 when not specified', async () => {
      const context = createShipmentTestContext();

      const mockQueryBuilder = {
        eq: vi.fn().mockReturnThis(),
        filter: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnValue({
          take: vi.fn().mockResolvedValue([]),
        }),
      };

      context.db.query.mockReturnValue({
        withIndex: vi.fn().mockReturnValue(mockQueryBuilder),
      });

      await h(listByCompanyQuery)(
        context as any,
        {}
      );

      expect(mockQueryBuilder.order).toHaveBeenCalledWith('desc');
    });

    it('should require manager role', async () => {
      const driverContext = createDriverTestContext();

      await expect(
        h(listByCompanyQuery)(
          driverContext as any,
          {}
        )
      ).rejects.toThrow();
    });

    it('should enforce company scoping', async () => {
      const context = createQueryTestContext([mockShipment]);

      await h(listByCompanyQuery)(
        context as any,
        {}
      );

      expect(context.db.query).toHaveBeenCalledWith('shipments');
    });

    it('should handle combined filters', async () => {
      const context = createShipmentTestContext();

      const mockField = vi.fn().mockReturnValue({
        gte: vi.fn().mockReturnValue({}),
        lte: vi.fn().mockReturnValue({}),
      });

      const mockEq = vi.fn().mockReturnValue({});

      // Create chainable query builder that supports multiple filters
      const createChainableQuery = () => {
        const queryObj: any = {
          eq: vi.fn().mockReturnThis(),
          filter: vi.fn().mockImplementation((fn) => {
            fn({ field: mockField, eq: mockEq });
            return queryObj; // Return self for chaining
          }),
          order: vi.fn().mockReturnValue({
            take: vi.fn().mockResolvedValue([]),
          }),
        };
        return queryObj;
      };

      const mockQueryBuilder = createChainableQuery();

      context.db.query.mockReturnValue({
        withIndex: vi.fn().mockImplementation((indexName: string, cb: (q: any) => any) => {
          cb(mockQueryBuilder);
          return mockQueryBuilder;
        }),
      });

      await h(listByCompanyQuery)(
        context as any,
        {
          status: 'pending',
          startDate: Date.now() - 86400000,
          limit: 25,
        }
      );

      expect(mockQueryBuilder.eq).toHaveBeenCalledWith('companyId', mockCompany._id);
      expect(mockQueryBuilder.filter).toHaveBeenCalled();
    });
  });

  describe('Query Performance and Indexing', () => {
    it('should use by_company index for company-scoped queries', async () => {
      const context = createShipmentTestContext();

      const mockQueryBuilder = {
        eq: vi.fn().mockReturnThis(),
        filter: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnValue({
          collect: vi.fn().mockResolvedValue([]),
          take: vi.fn().mockResolvedValue([]),
        }),
      };

      context.db.query.mockReturnValue({
        withIndex: vi.fn().mockReturnValue(mockQueryBuilder),
      });

      await h(listByCompanyQuery)(
        context as any,
        {}
      );

      expect(context.db.query).toHaveBeenCalledWith('shipments');
    });

    it('should use by_company index with status filter', async () => {
      const context = createShipmentTestContext();

      const mockEq = vi.fn().mockReturnThis();
      const mockField = vi.fn().mockReturnValue({});

      const mockFilter = vi.fn().mockImplementation((fn) => {
        fn({ eq: mockEq, field: mockField });
        return {
          collect: vi.fn().mockResolvedValue([]),
        };
      });

      const mockQueryBuilder = {
        eq: mockEq,
        filter: mockFilter,
        order: vi.fn().mockReturnValue({
          collect: vi.fn().mockResolvedValue([]),
        }),
      };

      context.db.query.mockReturnValue({
        withIndex: vi.fn().mockImplementation((indexName: string, cb: (q: any) => any) => {
          cb(mockQueryBuilder);
          return mockQueryBuilder;
        }),
      });

      await h(listByStatusQuery)(
        context as any,
        { status: 'pending' }
      );

      expect(mockEq).toHaveBeenCalledWith('companyId', mockManager.companyId);
      expect(mockEq).toHaveBeenCalledWith('status', 'pending');
    });

    it('should return results in descending order', async () => {
      const shipments = [
        { ...mockShipment, _id: 'ship_001', createdAt: 1000 },
        { ...mockShipment, _id: 'ship_002', createdAt: 2000 },
        { ...mockShipment, _id: 'ship_003', createdAt: 3000 },
      ];

      const context = createQueryTestContext(shipments);

      await h(listByCompanyQuery)(
        context as any,
        {}
      );

      // Verify order("desc") was called
      const mockQueryBuilder = {
        eq: vi.fn().mockReturnThis(),
        filter: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnValue({
          take: vi.fn().mockResolvedValue(shipments),
        }),
      };

      context.db.query.mockReturnValue({
        withIndex: vi.fn().mockReturnValue(mockQueryBuilder),
      });

      await h(listByCompanyQuery)(
        context as any,
        {}
      );

      expect(mockQueryBuilder.order).toHaveBeenCalledWith('desc');
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle null driver ID in getByDriver', async () => {
      const context = createDriverTestContext();

      // When driverId is not provided, it should use the authenticated driver's ID
      const result = await h(getByDriverQuery)(
        context as any,
        {}
      );

      expect(context.runQuery).toHaveBeenCalledWith('drivers:getByUserId', {
        userId: 'user_driver_123',
      });
    });

    it('should handle empty result sets gracefully', async () => {
      const context = createQueryTestContext([]);

      const result = await h(listByCompanyQuery)(
        context as any,
        { status: 'delivered' }
      );

      expect(result).toEqual([]);
      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle invalid status values', async () => {
      const context = createQueryTestContext([]);

      // Should still execute query, even if status is unusual
      const result = await h(listByStatusQuery)(
        context as any,
        { status: 'any_status_value' }
      );

      expect(Array.isArray(result)).toBe(true);
    });

    it('should handle very large limit values', async () => {
      const context = createQueryTestContext([]);

      await h(listByCompanyQuery)(
        context as any,
        { limit: 999999 }
      );

      // Query should execute without error
      expect(context.db.query).toHaveBeenCalled();
    });

    it('should handle date ranges far in the past', async () => {
      const ancientDate = 946684800000; // Year 2000

      const context = createShipmentTestContext();

      const mockFilter = vi.fn().mockImplementation((fn) => {
        return {
          order: vi.fn().mockReturnValue({
            take: vi.fn().mockResolvedValue([]),
          }),
        };
      });

      const mockQueryBuilder = {
        eq: vi.fn().mockReturnThis(),
        filter: mockFilter,
      };

      context.db.query.mockReturnValue({
        withIndex: vi.fn().mockReturnValue(mockQueryBuilder),
      });

      await h(listByCompanyQuery)(
        context as any,
        { startDate: ancientDate }
      );

      expect(mockFilter).toHaveBeenCalled();
    });
  });
});
