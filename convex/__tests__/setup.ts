/// <reference path="./global.d.ts" />

/**
 * NEXUS Fleet Management - Convex Test Setup
 *
 * Setup file for Convex backend tests. This file imports and re-exports
 * all utilities from the existing testHelpers.ts file to avoid code duplication.
 *
 * The setup file is automatically loaded by vitest.config.ts before all tests.
 *
 * USAGE:
 *   This file is automatically loaded by vitest. All utilities from testHelpers.ts
 *   are available globally in test files.
 */

import { beforeAll, afterEach, vi } from 'vitest';

// Re-export all utilities from the existing testHelpers.ts
// This avoids code duplication and ensures consistency
export * from './testHelpers';

// Re-export the actual requireRole function from auth.ts for testing
import { requireRole as originalRequireRole } from '../lib/auth';

/**
 * Mocked version of requireRole for testing
 * This wrapper allows us to control the mock context in tests
 *
 * USAGE:
 *   const user = await mockRequireRole(mockCtx, ['admin', 'manager']);
 */
export async function mockRequireRole(
  mockCtx: any,
  allowedRoles: string[]
): Promise<any> {
  // Use the original requireRole but with mocked context
  // The test should provide mockCtx.runQuery to return appropriate user data
  return originalRequireRole(mockCtx, allowedRoles);
}

/**
 * GLOBAL TEST SETUP
 */

beforeAll(() => {
  // Setup Convex test environment
  process.env.CONVEX_URL = 'http://localhost:3217';
  process.env.NODE_ENV = 'test';
});

afterEach(() => {
  // Clean up mocks between tests
  vi.clearAllMocks();
});

/**
 * MOCK CONVEX VALIDATORS
 *
 * These are simplified mock validators for testing schema validation.
 * In production, Convex uses actual validators from 'convex/values'.
 */

export const mockValidators = {
  object: (schema: any) => ({
    parse: (data: any) => {
      if (typeof data !== 'object' || data === null) {
        throw new Error('Expected object');
      }
      return data;
    },
  }),
  string: () => ({
    parse: (data: any) => {
      if (typeof data !== 'string') {
        throw new Error('Expected string');
      }
      return data;
    },
  }),
  number: () => ({
    parse: (data: any) => {
      if (typeof data !== 'number') {
        throw new Error('Expected number');
      }
      return data;
    },
  }),
  boolean: () => ({
    parse: (data: any) => {
      if (typeof data !== 'boolean') {
        throw new Error('Expected boolean');
      }
      return data;
    },
  }),
  optional: (validator: any) => validator,
  array: (validator: any) => ({
    parse: (data: any) => {
      if (!Array.isArray(data)) {
        throw new Error('Expected array');
      }
      return data;
    },
  }),
  id: (tableName: string) => ({
    parse: (data: any) => {
      if (typeof data !== 'string') {
        throw new Error('Expected ID string');
      }
      return data;
    },
  }),
  union: (...types: any[]) => ({
    parse: (data: any) => data,
  }),
  literal: (value: any) => ({
    parse: (data: any) => {
      if (data !== value) {
        throw new Error(`Expected literal value: ${value}`);
      }
      return data;
    },
  }),
  null: () => ({
    parse: (data: any) => {
      if (data !== null) {
        throw new Error('Expected null');
      }
      return data;
    },
  }),
  float64: () => ({
    parse: (data: any) => {
      if (typeof data !== 'number') {
        throw new Error('Expected number');
      }
      return data;
    },
  }),
};

/**
 * SCHEMA VALIDATION HELPERS
 */

/**
 * Validate data against a Convex schema type
 *
 * USAGE:
 *   const isValid = validateSchema('shipments', shipmentData);
 */
export function validateSchema(schemaType: string, data: any): boolean {
  // Placeholder for actual Convex schema validation
  // In production, this would use the actual schema validators
  if (!data || typeof data !== 'object') {
    return false;
  }
  return true;
}
