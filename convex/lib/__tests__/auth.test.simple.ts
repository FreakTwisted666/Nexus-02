/**
 * Simple smoke test for auth module
 */

import { describe, it, expect } from 'vitest';

import { AuthError, isAuthError, getAuthErrorCode } from '../auth';

describe('Auth Module Smoke Test', () => {
  it('should create AuthError correctly', () => {
    const error = new AuthError('Test error', 'UNAUTHORIZED');
    expect(error.message).toBe('Test error');
    expect(error.code).toBe('UNAUTHORIZED');
    expect(error.name).toBe('AuthError');
  });

  it('should identify AuthError instances', () => {
    const authError = new AuthError('Test', 'FORBIDDEN');
    expect(isAuthError(authError)).toBe(true);

    const genericError = new Error('Generic');
    expect(isAuthError(genericError)).toBe(false);
  });

  it('should get error codes correctly', () => {
    const authError = new AuthError('Test', 'INVALID_TOKEN');
    expect(getAuthErrorCode(authError)).toBe('INVALID_TOKEN');

    const genericError = new Error('Generic');
    expect(getAuthErrorCode(genericError)).toBe('UNKNOWN');
  });
});

console.log('✅ Auth module smoke test loaded successfully');
