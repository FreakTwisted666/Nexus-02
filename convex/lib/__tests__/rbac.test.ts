/**
 * Unit tests for RBAC helpers in `convex/lib/auth.ts`.
 *
 * Coverage focus:
 * - requireManager()
 * - requireDriver()
 * - canAccessDriverData()
 */

import { describe, expect, it, vi } from 'vitest';

import { testCompany1, testCompany2 } from '../../__tests__/fixtures/companies.fixture';
import { testDriverUser1, testManagerUser } from '../../__tests__/fixtures/users.fixture';
import { mockConvexContext } from '../../__tests__/testHelpers';
import type { Id } from '../../_generated/dataModel';
import { canAccessDriverData, requireDriver, requireManager } from '../auth';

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

describe('convex/lib/auth - RBAC helpers', () => {
  it('requireManager() throws for drivers', async () => {
    const ctx = mockConvexContext({
      auth: { getUserIdentity: vi.fn().mockResolvedValue(clerkIdentity(testDriverUser1.clerkUserId)) },
    });

    ctx.runQuery.mockImplementation(async (query: string, args: Record<string, unknown>) => {
      if (query === 'drivers:getByUserId' && typeof args.userId === 'string') {
        return driverRecord({
          id: 'driver_driver_001' as Id<'drivers'>,
          userId: testDriverUser1.clerkUserId,
          companyId: testCompany1._id,
        });
      }
      if (query === 'users:getProfile') {return { role: 'driver' };}
      return null;
    });

    await expect(requireManager(ctx)).rejects.toMatchObject({ name: 'AuthError', code: 'FORBIDDEN' });
  });

  it('requireDriver() throws for managers', async () => {
    const ctx = mockConvexContext({
      auth: { getUserIdentity: vi.fn().mockResolvedValue(clerkIdentity(testManagerUser.clerkUserId)) },
    });

    ctx.runQuery.mockImplementation(async (query: string, args: Record<string, unknown>) => {
      if (query === 'drivers:getByUserId' && typeof args.userId === 'string') {
        return driverRecord({
          id: 'driver_manager_001' as Id<'drivers'>,
          userId: testManagerUser.clerkUserId,
          companyId: testCompany1._id,
        });
      }
      if (query === 'users:getProfile') {return { role: 'manager' };}
      return null;
    });

    await expect(requireDriver(ctx)).rejects.toMatchObject({ name: 'AuthError', code: 'FORBIDDEN' });
  });

  it('canAccessDriverData() denies cross-company driver access for managers', async () => {
    const targetDriverId = 'driver_other_company_001' as Id<'drivers'>;

    const ctx = mockConvexContext({
      auth: { getUserIdentity: vi.fn().mockResolvedValue(clerkIdentity(testManagerUser.clerkUserId)) },
    });

    ctx.runQuery.mockImplementation(async (query: string, args: Record<string, unknown>) => {
      if (query === 'drivers:getByUserId' && typeof args.userId === 'string') {
        return driverRecord({
          id: 'driver_manager_001' as Id<'drivers'>,
          userId: testManagerUser.clerkUserId,
          companyId: testCompany1._id,
        });
      }
      if (query === 'users:getProfile') {return { role: 'manager' };}
      if (query === 'drivers:get' && typeof args.id === 'string') {
        return driverRecord({
          id: targetDriverId,
          userId: 'clerk_driver_other_company',
          companyId: testCompany2._id,
        });
      }
      return null;
    });

    await expect(canAccessDriverData(ctx, targetDriverId)).rejects.toMatchObject({
      name: 'AuthError',
      code: 'FORBIDDEN',
    });
  });

  it('canAccessDriverData() allows manager access within the same company', async () => {
    const targetDriverId = 'driver_same_company_001' as Id<'drivers'>;

    const ctx = mockConvexContext({
      auth: { getUserIdentity: vi.fn().mockResolvedValue(clerkIdentity(testManagerUser.clerkUserId)) },
    });

    ctx.runQuery.mockImplementation(async (query: string, args: Record<string, unknown>) => {
      if (query === 'drivers:getByUserId' && typeof args.userId === 'string') {
        return driverRecord({
          id: 'driver_manager_001' as Id<'drivers'>,
          userId: testManagerUser.clerkUserId,
          companyId: testCompany1._id,
        });
      }
      if (query === 'users:getProfile') {
        return {
          role: 'manager',
          companyId: testCompany1._id,
        };
      }
      if (query === 'drivers:get' && typeof args.id === 'string') {
        return driverRecord({
          id: targetDriverId,
          userId: testDriverUser1.clerkUserId,
          companyId: testCompany1._id,
        });
      }
      return null;
    });

    await expect(canAccessDriverData(ctx, targetDriverId)).resolves.toBe(true);
  });

  it('canAccessDriverData() allows drivers to access only their own driver record', async () => {
    const driverId = 'driver_test_001' as Id<'drivers'>;

    const ctx = mockConvexContext({
      auth: { getUserIdentity: vi.fn().mockResolvedValue(clerkIdentity(testDriverUser1.clerkUserId)) },
    });

    ctx.runQuery.mockImplementation(async (query: string, args: Record<string, unknown>) => {
      if (query === 'drivers:getByUserId' && typeof args.userId === 'string') {
        return driverRecord({ id: driverId, userId: testDriverUser1.clerkUserId, companyId: testCompany1._id });
      }
      if (query === 'users:getProfile') {return { role: 'driver' };}
      return null;
    });

    await expect(canAccessDriverData(ctx, driverId)).resolves.toBe(true);
    await expect(canAccessDriverData(ctx, 'driver_someone_else' as Id<'drivers'>)).rejects.toMatchObject({
      name: 'AuthError',
      code: 'FORBIDDEN',
    });
  });
});

