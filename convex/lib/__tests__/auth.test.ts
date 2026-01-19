import { describe, it, expect, vi, beforeEach } from 'vitest';

import { mockConvexContext, createTestDriver } from '../../__tests__/testHelpers';
import type { Id } from '../../_generated/dataModel';
import {
  getUserIdentity,
  requireRole,
  canAccessDriverData,
  AuthError,
  getCompanyForUser,
  requireManager,
  requireDriver,
  requireAdmin
} from '../auth';

describe('Auth Module', () => {
  describe('getUserIdentity', () => {
    it('should return identity when authenticated', async () => {
      const ctx = mockConvexContext();
      const identity = await getUserIdentity(ctx);
      expect(identity).toEqual({
        subject: 'test_user_id',
        tokenIdentifier: 'test_token',
        name: 'Test User',
        email: 'test@example.com',
      });
    });

    it('should throw UNAUTHORIZED when not authenticated', async () => {
      const ctx = mockConvexContext({
        auth: {
          getUserIdentity: vi.fn().mockResolvedValue(null),
          getToken: vi.fn().mockResolvedValue(null),
        },
      });

      await expect(getUserIdentity(ctx)).rejects.toThrow(AuthError);
      await expect(getUserIdentity(ctx)).rejects.toThrow('Unauthorized');
    });
  });

  describe('requireRole', () => {
    let ctx: ReturnType<typeof mockConvexContext>;
    const mockDriver = createTestDriver({
      companyId: 'comp_test_company' as Id<'companies'>,
      userId: 'test_user_id',
    });

    beforeEach(() => {
      ctx = mockConvexContext();
      // Mock driver lookup
      ctx.runQuery.mockImplementation(async (name, args: any) => {
        if (name === 'drivers:getByUserId' && args.userId === 'test_user_id') {
          return mockDriver;
        }
        if (name === 'users:getProfile') {
          return null; // Default behavior
        }
        return null;
      });
    });

    it('should return user context when role matches (driver default)', async () => {
      const user = await requireRole(ctx, ['driver']);
      expect(user).toMatchObject({
        userId: 'test_user_id',
        role: 'driver',
        companyId: 'comp_test_company',
      });
    });

    it('should allow multiple allowed roles', async () => {
      const user = await requireRole(ctx, ['manager', 'driver']);
      expect(user.role).toBe('driver');
    });

    it('should throw FORBIDDEN when role does not match', async () => {
      await expect(requireRole(ctx, ['manager'])).rejects.toThrow('Forbidden');
    });

    it('should respect explicit user role from users:getProfile', async () => {
      ctx.runQuery.mockImplementation(async (name, args: any) => {
        if (name === 'drivers:getByUserId') {return mockDriver;}
        if (name === 'users:getProfile') {return { role: 'manager' };}
        return null;
      });

      const user = await requireRole(ctx, ['manager']);
      expect(user.role).toBe('manager');
    });
    
    it('should throw UNAUTHORIZED if driver profile not found', async () => {
       ctx.runQuery.mockImplementation(async (name, args: any) => {
        return null; // No driver found
      });
      await expect(requireRole(ctx, ['driver'])).rejects.toThrow('User profile not found');
    });
  });

  describe('canAccessDriverData', () => {
    let ctx: ReturnType<typeof mockConvexContext>;
    const myDriverId = 'driver_test_driver' as Id<'drivers'>;
    const otherDriverId = 'driver_other_driver' as Id<'drivers'>;
    
    const myDriver = createTestDriver({
        _id: myDriverId,
        companyId: 'comp_test_company' as Id<'companies'>,
        userId: 'test_user_id'
    });
    
    const otherDriverSameCompany = createTestDriver({
        _id: otherDriverId,
        companyId: 'comp_test_company' as Id<'companies'>,
        userId: 'other_user'
    });

    const otherDriverDiffCompany = createTestDriver({
        _id: 'driver_diff_company' as Id<'drivers'>,
        companyId: 'comp_other_company' as Id<'companies'>,
        userId: 'diff_user'
    });

    beforeEach(() => {
        ctx = mockConvexContext();
    });

    it('should allow driver to access their own data', async () => {
        // Setup context as driver
        ctx.runQuery.mockImplementation(async (name, args: any) => {
            if (name === 'drivers:getByUserId') {return myDriver;}
            return null;
        });

        const result = await canAccessDriverData(ctx, myDriverId);
        expect(result).toBe(true);
    });

    it('should deny driver access to other driver data', async () => {
        // Setup context as driver
        ctx.runQuery.mockImplementation(async (name, args: any) => {
            if (name === 'drivers:getByUserId') {return myDriver;}
            return null;
        });

        await expect(canAccessDriverData(ctx, otherDriverId)).rejects.toThrow('Forbidden');
    });

    it('should allow manager to access driver in same company', async () => {
        // Setup context as manager
        ctx.runQuery.mockImplementation(async (name, args: any) => {
            if (name === 'drivers:getByUserId') {return myDriver;}
            if (name === 'users:getProfile') {
                return {
                    role: 'manager',
                    companyId: 'comp_test_company' as Id<'companies'>
                };
            }
            if (name === 'drivers:get' && args.id === otherDriverId) {return otherDriverSameCompany;}
            return null;
        });

        const result = await canAccessDriverData(ctx, otherDriverId);
        expect(result).toBe(true);
    });

    it('should deny manager access to driver in different company', async () => {
        // Setup context as manager
        ctx.runQuery.mockImplementation(async (name, args: any) => {
            if (name === 'drivers:getByUserId') {return myDriver;}
            if (name === 'users:getProfile') {
                return {
                    role: 'manager',
                    companyId: 'comp_test_company' as Id<'companies'>
                };
            }
            if (name === 'drivers:get') {return otherDriverDiffCompany;}
            return null;
        });

        await expect(canAccessDriverData(ctx, 'driver_diff_company')).rejects.toThrow('Forbidden');
    });
  });

  describe('getCompanyForUser', () => {
    it('should return companyId for valid user', async () => {
      const ctx = mockConvexContext();
      const mockDriver = createTestDriver({ companyId: 'comp_123' as Id<'companies'> });
      
      ctx.runQuery.mockResolvedValue(mockDriver);
      
      const companyId = await getCompanyForUser(ctx, 'user_123');
      expect(companyId).toBe('comp_123');
    });

    it('should throw error if user not found', async () => {
       const ctx = mockConvexContext();
       ctx.runQuery.mockResolvedValue(null);
       await expect(getCompanyForUser(ctx, 'user_unknown')).rejects.toThrow('User not found');
    });
  });
});