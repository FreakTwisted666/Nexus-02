/**
 * NEXUS Authentication Utility Functions Tests
 *
 * Tests for utility functions and audit logging in auth module:
 * - createAuditLog()
 * - isAuthError()
 * - getAuthErrorCode()
 */

import { describe, it, expect, vi } from 'vitest';

import { mockConvexContext } from '../../__tests__/testHelpers';
import type { Id } from '../../_generated/dataModel';
import {
  createAuditLog,
  isAuthError,
  getAuthErrorCode,
  AuthError,
  type AuthenticatedUser,
} from '../auth';

describe('Auth Utility Functions', () => {
  describe('createAuditLog', () => {
    it('should create an audit log entry with all required fields', async () => {
      const ctx = mockConvexContext();
      const user: AuthenticatedUser = {
        userId: 'test_user_id',
        role: 'manager',
        companyId: 'comp_test_company' as Id<'companies'>,
        name: 'Test Manager',
        email: 'manager@test.com',
      };

      await createAuditLog(
        ctx,
        user,
        'shipment.created',
        'shipment',
        'ship_test_shipment',
        {
          before: { status: 'pending' },
          after: { status: 'assigned' },
        },
        {
          assignedBy: 'AI',
          confidenceScore: 0.92,
        }
      );

      // Verify that runMutation was called with the correct arguments
      expect(ctx.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          companyId: 'comp_test_company',
          userId: 'test_user_id',
          userRole: 'manager',
          action: 'shipment.created',
          entityType: 'shipment',
          entityId: 'ship_test_shipment',
          changes: {
            before: { status: 'pending' },
            after: { status: 'assigned' },
          },
          metadata: {
            assignedBy: 'AI',
            confidenceScore: 0.92,
          },
          timestamp: expect.any(Number),
        })
      );
    });

    it('should create an audit log entry without optional fields', async () => {
      const ctx = mockConvexContext();
      const user: AuthenticatedUser = {
        userId: 'test_user_id',
        role: 'driver',
        companyId: 'comp_test_company' as Id<'companies'>,
      };

      await createAuditLog(ctx, user, 'route.started', 'route', 'route_test_route');

      expect(ctx.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          companyId: 'comp_test_company',
          userId: 'test_user_id',
          userRole: 'driver',
          action: 'route.started',
          entityType: 'route',
          entityId: 'route_test_route',
          timestamp: expect.any(Number),
        })
      );
    });

    it('should create an audit log entry with only metadata', async () => {
      const ctx = mockConvexContext();
      const user: AuthenticatedUser = {
        userId: 'admin_user_id',
        role: 'admin',
        companyId: 'comp_test_company' as Id<'companies'>,
      };

      await createAuditLog(
        ctx,
        user,
        'user.role_changed',
        'user',
        'user_target_user',
        undefined,
        {
          oldRole: 'driver',
          newRole: 'manager',
          changedBy: 'admin',
        }
      );

      expect(ctx.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'user.role_changed',
          entityType: 'user',
          entityId: 'user_target_user',
          metadata: {
            oldRole: 'driver',
            newRole: 'manager',
            changedBy: 'admin',
          },
        })
      );
    });

    it('should create an audit log entry with only changes', async () => {
      const ctx = mockConvexContext();
      const user: AuthenticatedUser = {
        userId: 'test_user_id',
        role: 'manager',
        companyId: 'comp_test_company' as Id<'companies'>,
      };

      await createAuditLog(ctx, user, 'shipment.updated', 'shipment', 'ship_test_shipment', {
        before: { priority: 'normal' },
        after: { priority: 'high' },
      });

      expect(ctx.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'shipment.updated',
          changes: {
            before: { priority: 'normal' },
            after: { priority: 'high' },
          },
        })
      );
    });

    it('should include current timestamp in audit log', async () => {
      const ctx = mockConvexContext();
      const user: AuthenticatedUser = {
        userId: 'test_user_id',
        role: 'manager',
        companyId: 'comp_test_company' as Id<'companies'>,
      };

      const beforeTimestamp = Date.now();
      await createAuditLog(ctx, user, 'test.action', 'test', 'test_id');
      const afterTimestamp = Date.now();

      expect(ctx.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          timestamp: expect.any(Number),
        })
      );

      const callArgs = ctx.runMutation.mock.calls[0][1] as Record<string, unknown>;
      expect(callArgs.timestamp).toBeGreaterThanOrEqual(beforeTimestamp);
      expect(callArgs.timestamp).toBeLessThanOrEqual(afterTimestamp);
    });
  });

  describe('isAuthError', () => {
    it('should return true for AuthError instances', () => {
      const authError = new AuthError('Test error', 'UNAUTHORIZED');
      expect(isAuthError(authError)).toBe(true);
    });

    it('should return true for all AuthError codes', () => {
      const unauthorizedError = new AuthError('Unauthorized', 'UNAUTHORIZED');
      const forbiddenError = new AuthError('Forbidden', 'FORBIDDEN');
      const invalidTokenError = new AuthError('Invalid token', 'INVALID_TOKEN');

      expect(isAuthError(unauthorizedError)).toBe(true);
      expect(isAuthError(forbiddenError)).toBe(true);
      expect(isAuthError(invalidTokenError)).toBe(true);
    });

    it('should return false for regular Error instances', () => {
      const regularError = new Error('Regular error');
      expect(isAuthError(regularError)).toBe(false);
    });

    it('should return false for TypeError instances', () => {
      const typeError = new TypeError('Type error');
      expect(isAuthError(typeError)).toBe(false);
    });

    it('should return false for null', () => {
      expect(isAuthError(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(isAuthError(undefined)).toBe(false);
    });

    it('should return false for non-Error objects', () => {
      expect(isAuthError({ message: 'Not an error' })).toBe(false);
      expect(isAuthError('string error')).toBe(false);
      expect(isAuthError(123)).toBe(false);
    });
  });

  describe('getAuthErrorCode', () => {
    it('should return the error code for AuthError instances', () => {
      const unauthorizedError = new AuthError('Unauthorized', 'UNAUTHORIZED');
      expect(getAuthErrorCode(unauthorizedError)).toBe('UNAUTHORIZED');

      const forbiddenError = new AuthError('Forbidden', 'FORBIDDEN');
      expect(getAuthErrorCode(forbiddenError)).toBe('FORBIDDEN');

      const invalidTokenError = new AuthError('Invalid token', 'INVALID_TOKEN');
      expect(getAuthErrorCode(invalidTokenError)).toBe('INVALID_TOKEN');
    });

    it('should return "UNKNOWN" for regular Error instances', () => {
      const regularError = new Error('Regular error');
      expect(getAuthErrorCode(regularError)).toBe('UNKNOWN');
    });

    it('should return "UNKNOWN" for TypeError instances', () => {
      const typeError = new TypeError('Type error');
      expect(getAuthErrorCode(typeError)).toBe('UNKNOWN');
    });

    it('should return "UNKNOWN" for null', () => {
      expect(getAuthErrorCode(null)).toBe('UNKNOWN');
    });

    it('should return "UNKNOWN" for undefined', () => {
      expect(getAuthErrorCode(undefined)).toBe('UNKNOWN');
    });

    it('should return "UNKNOWN" for non-Error objects', () => {
      expect(getAuthErrorCode({ message: 'Not an error' })).toBe('UNKNOWN');
      expect(getAuthErrorCode('string error')).toBe('UNKNOWN');
      expect(getAuthErrorCode(123)).toBe('UNKNOWN');
    });

    it('should return "UNKNOWN" for errors without code property', () => {
      const customError = {
        name: 'CustomError',
        message: 'Custom error message',
      };
      expect(getAuthErrorCode(customError)).toBe('UNKNOWN');
    });
  });

  describe('AuthError', () => {
    it('should create AuthError with UNAUTHORIZED code', () => {
      const error = new AuthError('Unauthorized access', 'UNAUTHORIZED');
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe('AuthError');
      expect(error.message).toBe('Unauthorized access');
      expect(error.code).toBe('UNAUTHORIZED');
    });

    it('should create AuthError with FORBIDDEN code', () => {
      const error = new AuthError('Access forbidden', 'FORBIDDEN');
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe('AuthError');
      expect(error.message).toBe('Access forbidden');
      expect(error.code).toBe('FORBIDDEN');
    });

    it('should create AuthError with INVALID_TOKEN code', () => {
      const error = new AuthError('Invalid token provided', 'INVALID_TOKEN');
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe('AuthError');
      expect(error.message).toBe('Invalid token provided');
      expect(error.code).toBe('INVALID_TOKEN');
    });

    it('should have stack trace', () => {
      const error = new AuthError('Test error', 'UNAUTHORIZED');
      expect(error.stack).toBeDefined();
      expect(error.stack).toContain('AuthError');
    });
  });
});
