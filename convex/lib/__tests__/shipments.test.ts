/**
 * Unit tests for shipment scoping helpers in `convex/lib/auth.ts`.
 *
 * Coverage focus:
 * - requireCompanyShipment()
 */

import { describe, expect, it, vi } from 'vitest';

import { testCompany1, testCompany2 } from '../../__tests__/fixtures/companies.fixture';
import { testDriverUser1, testManagerUser } from '../../__tests__/fixtures/users.fixture';
import { mockConvexContext } from '../../__tests__/testHelpers';
import type { Id } from '../../_generated/dataModel';
import { requireCompanyShipment } from '../auth';

function clerkIdentity(subject: string): { subject: string } {
  return { subject };
}

function driverRecord(params: { id: Id<'drivers'>; userId: string; companyId: Id<'companies'> }): {
  _id: Id<'drivers'>;
  userId: string;
  companyId: Id<'companies'>;
} {
  return { _id: params.id, userId: params.userId, companyId: params.companyId };
}

function shipmentRecord(params: {
  id: Id<'shipments'>;
  companyId: Id<'companies'>;
  driverId?: Id<'drivers'>;
}): { _id: Id<'shipments'>; companyId: Id<'companies'>; driverId?: Id<'drivers'> } {
  return { _id: params.id, companyId: params.companyId, driverId: params.driverId };
}

describe('convex/lib/auth - shipment scoping helpers', () => {
  it('requireCompanyShipment() returns shipment for same company', async () => {
    const shipmentId = 'ship_test_same_company' as Id<'shipments'>;
    const ctx = mockConvexContext({
      auth: { getUserIdentity: vi.fn().mockResolvedValue(clerkIdentity(testManagerUser.clerkUserId)) },
    });

    const managerDriver = driverRecord({
      id: 'driver_manager_001' as Id<'drivers'>,
      userId: testManagerUser.clerkUserId,
      companyId: testCompany1._id,
    });

    const shipment = shipmentRecord({ id: shipmentId, companyId: testCompany1._id });

    ctx.runQuery.mockImplementation(async (query: string, args: Record<string, unknown>) => {
      if (query === 'drivers:getByUserId' && typeof args.userId === 'string') {return managerDriver;}
      if (query === 'users:getProfile') {return { role: 'manager', companyId: testCompany1._id };}
      if (query === 'shipments:get' && typeof args.id === 'string') {return shipment;}
      return null;
    });

    await expect(requireCompanyShipment(ctx, shipmentId)).resolves.toMatchObject({ _id: shipmentId, companyId: testCompany1._id });
  });

  it('requireCompanyShipment() throws for other company shipment', async () => {
    const shipmentId = 'ship_test_other_company' as Id<'shipments'>;
    const ctx = mockConvexContext({
      auth: { getUserIdentity: vi.fn().mockResolvedValue(clerkIdentity(testManagerUser.clerkUserId)) },
    });

    const managerDriver = driverRecord({
      id: 'driver_manager_001' as Id<'drivers'>,
      userId: testManagerUser.clerkUserId,
      companyId: testCompany1._id,
    });

    const shipment = shipmentRecord({ id: shipmentId, companyId: testCompany2._id });

    ctx.runQuery.mockImplementation(async (query: string, args: Record<string, unknown>) => {
      if (query === 'drivers:getByUserId' && typeof args.userId === 'string') {return managerDriver;}
      if (query === 'users:getProfile') {return { role: 'manager', companyId: testCompany1._id };}
      if (query === 'shipments:get' && typeof args.id === 'string') {return shipment;}
      return null;
    });

    await expect(requireCompanyShipment(ctx, shipmentId)).rejects.toMatchObject({ name: 'AuthError', code: 'FORBIDDEN' });
  });

  it('requireCompanyShipment() throws unauthorized when shipment does not exist', async () => {
    const shipmentId = 'ship_test_missing' as Id<'shipments'>;
    const ctx = mockConvexContext({
      auth: { getUserIdentity: vi.fn().mockResolvedValue(clerkIdentity(testManagerUser.clerkUserId)) },
    });

    const managerDriver = driverRecord({
      id: 'driver_manager_001' as Id<'drivers'>,
      userId: testManagerUser.clerkUserId,
      companyId: testCompany1._id,
    });

    ctx.runQuery.mockImplementation(async (query: string, args: Record<string, unknown>) => {
      if (query === 'drivers:getByUserId' && typeof args.userId === 'string') {return managerDriver;}
      if (query === 'users:getProfile') {return { role: 'manager' };}
      if (query === 'shipments:get') {return null;}
      return null;
    });

    await expect(requireCompanyShipment(ctx, shipmentId)).rejects.toMatchObject({ name: 'AuthError', code: 'UNAUTHORIZED' });
  });

  it('requireCompanyShipment() allows driver access only to assigned shipments', async () => {
    const driverId = 'driver_test_001' as Id<'drivers'>;
    const shipmentAssigned = shipmentRecord({
      id: 'ship_assigned_to_driver' as Id<'shipments'>,
      companyId: testCompany1._id,
      driverId,
    });
    const shipmentAssignedToOtherDriver = shipmentRecord({
      id: 'ship_assigned_to_other_driver' as Id<'shipments'>,
      companyId: testCompany1._id,
      driverId: 'driver_someone_else' as Id<'drivers'>,
    });

    const ctx = mockConvexContext({
      auth: { getUserIdentity: vi.fn().mockResolvedValue(clerkIdentity(testDriverUser1.clerkUserId)) },
    });

    ctx.runQuery.mockImplementation(async (query: string, args: Record<string, unknown>) => {
      if (query === 'drivers:getByUserId' && typeof args.userId === 'string') {
        return driverRecord({ id: driverId, userId: testDriverUser1.clerkUserId, companyId: testCompany1._id });
      }
      if (query === 'users:getProfile') {
        return { _id: 'user_test', userId: testDriverUser1.clerkUserId, role: 'driver', companyId: testCompany1._id };
      }
      if (query === 'shipments:get' && typeof args.id === 'string') {
        if (args.id === shipmentAssigned._id) {return shipmentAssigned;}
        if (args.id === shipmentAssignedToOtherDriver._id) {return shipmentAssignedToOtherDriver;}
      }
      return null;
    });

    await expect(requireCompanyShipment(ctx, shipmentAssigned._id)).resolves.toMatchObject({ _id: shipmentAssigned._id });
    await expect(requireCompanyShipment(ctx, shipmentAssignedToOtherDriver._id)).rejects.toMatchObject({
      name: 'AuthError',
      code: 'FORBIDDEN',
    });
  });
});

