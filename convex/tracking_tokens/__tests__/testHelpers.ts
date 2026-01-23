/**
 * NEXUS Fleet Management Platform
 *
 * Tracking Tokens Test Helpers
 *
 * Shared test utilities for tracking token tests.
 *
 * @module convex/tracking_tokens/__tests__/testHelpers
 */

import { vi } from 'vitest';
import type { Doc, Id } from '../../_generated/dataModel';

/**
 * Factory function to create a test tracking token
 * @param overrides - Optional properties to override defaults
 */
export function createTestTrackingToken(overrides: Partial<Doc<'tracking_tokens'>> = {}): Doc<'tracking_tokens'> {
  const companyId = overrides.companyId || ('comp_test_company' as Id<'companies'>);
  const shipmentId = overrides.shipmentId || ('ship_test_shipment' as Id<'shipments'>);

  return {
    _id: 'token_test_token' as Id<'tracking_tokens'>,
    shipmentId,
    token: 'NXS-ABC12345',
    companyId,
    active: true,
    expiresAt: undefined,
    createdAt: Date.now() - 60 * 60 * 1000,
    lastAccessedAt: undefined,
    ...overrides,
  };
}

/**
 * Query builder mock for testing Convex queries
 */
type QueryBuilder = {
  eq: (field: string, value: unknown) => QueryBuilder;
};

export function createQueryChain<T>(results: T[]) {
  const builder: QueryBuilder = {
    eq: vi.fn().mockReturnThis(),
  };

  return {
    withIndex: vi.fn((_indexName: string, cb: (q: QueryBuilder) => unknown) => {
      cb(builder);
      return {
        collect: vi.fn().mockResolvedValue(results),
        first: vi.fn().mockResolvedValue(results[0] || null),
        unique: vi.fn().mockResolvedValue(results[0] || null),
      };
    }),
  };
}
