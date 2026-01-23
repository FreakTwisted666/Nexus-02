/**
 * NEXUS Fleet Management Platform
 *
 * Tracking Tokens - Mutation Tests (TDD Phase 1: RED)
 *
 * Test suite for tracking token mutation functions.
 * These tests verify:
 * - Token generation for shipments
 * - Token uniqueness and collision handling
 * - Token revocation/deactivation
 * - Company-scoped access control
 *
 * @module convex/tracking_tokens/__tests__/mutations.test
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

import type { Doc, Id } from '../../_generated/dataModel';
import {
  mockConvexContext,
  createTestCompany,
  createTestShipment,
  createTestCustomer,
} from '../../__tests__/testHelpers';
import { createTestTrackingToken, createQueryChain } from './testHelpers';

import { generate, revoke } from '../generate';

// ===== TESTS =====

describe('Tracking Tokens Mutations - generate', () => {
  let mockCtx: MockConvexContext;
  let company: Doc<'companies'>;
  let shipment: Doc<'shipments'>;
  let customer: Doc<'customers'>;

  beforeEach(() => {
    company = createTestCompany();
    customer = createTestCustomer({ companyId: company._id });
    shipment = createTestShipment({
      companyId: company._id,
      customerId: customer._id,
    });

    mockCtx = mockConvexContext();
  });

  describe('Successful Token Generation', () => {
    it('should generate a new tracking token for shipment', async () => {
      const mutationDef = generate as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValue(shipment);
      mockCtx.db.query.mockReturnValue(
        createQueryChain<Doc<'tracking_tokens'>>([])
      );
      mockCtx.db.insert.mockResolvedValue('token_new_id' as Id<'tracking_tokens'>);

      const result = await mutationDef.handler(mockCtx, {
        shipmentId: shipment._id,
        companyId: company._id,
      });

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('isNew', true);
      expect(result).toHaveProperty('tokenId');
      expect(result.token).toMatch(/^NXS-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{9}$/);
    });

    it('should store token with correct properties', async () => {
      const mutationDef = generate as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValue(shipment);
      mockCtx.db.query.mockReturnValue(
        createQueryChain<Doc<'tracking_tokens'>>([])
      );
      mockCtx.db.insert.mockResolvedValue('token_new_id' as Id<'tracking_tokens'>);

      await mutationDef.handler(mockCtx, {
        shipmentId: shipment._id,
        companyId: company._id,
      });

      expect(mockCtx.db.insert).toHaveBeenCalledWith(
        'tracking_tokens',
        expect.objectContaining({
          shipmentId: shipment._id,
          companyId: company._id,
          active: true,
          token: expect.any(String),
          createdAt: expect.any(Number),
        })
      );
    });

    it('should verify shipment exists and belongs to company', async () => {
      const mutationDef = generate as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      const otherCompany = createTestCompany({
        _id: 'comp_other' as Id<'companies'>,
      });

      mockCtx.db.get.mockResolvedValue(shipment);

      await expect(
        mutationDef.handler(mockCtx, {
          shipmentId: shipment._id,
          companyId: otherCompany._id,
        })
      ).rejects.toThrow('does not belong to this company');
    });

    it('should reuse existing active token', async () => {
      const mutationDef = generate as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      const existingToken = createTestTrackingToken({
        shipmentId: shipment._id,
        companyId: company._id,
        active: true,
        token: 'NXS-EXIST123',
      });

      mockCtx.db.get.mockResolvedValue(shipment);
      mockCtx.db.query.mockReturnValue(
        createQueryChain([existingToken])
      );

      const result = await mutationDef.handler(mockCtx, {
        shipmentId: shipment._id,
        companyId: company._id,
      });

      expect(result).toMatchObject({
        token: 'NXS-EXIST123',
        isNew: false,
      });
      expect(mockCtx.db.insert).not.toHaveBeenCalled();
    });
  });

  describe('Token Collision Handling', () => {
    it('should retry on token collision', async () => {
      const mutationDef = generate as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValue(shipment);
      mockCtx.db.insert.mockResolvedValue('token_new_id' as Id<'tracking_tokens'>);

      // Mock to handle both by_shipment and by_token queries
      let byTokenCallCount = 0;
      mockCtx.db.query.mockImplementation((tableName: string) => {
        if (tableName !== 'tracking_tokens') {
          return createQueryChain([]);
        }

        // Return a chain that can handle both withIndex calls
        const mockChain: any = {
          eq: vi.fn().mockReturnThis(),
          filter: vi.fn().mockReturnThis(),
          collect: vi.fn().mockResolvedValue([]), // by_shipment returns empty (no existing tokens)
          first: vi.fn().mockImplementation(() => {
            byTokenCallCount++;
            // First call to by_token returns a token (collision), subsequent calls return none
            if (byTokenCallCount === 1) {
              return Promise.resolve(createTestTrackingToken());
            }
            return Promise.resolve(undefined);
          }),
        };

        return {
          withIndex: vi.fn().mockImplementation((_index, fn) => {
            fn(mockChain);
            return mockChain;
          }),
        };
      });

      const result = await mutationDef.handler(mockCtx, {
        shipmentId: shipment._id,
        companyId: company._id,
      });

      expect(result).toHaveProperty('isNew', true);
      expect(byTokenCallCount).toBeGreaterThan(1);
    });

    it('should throw error after max retry attempts', async () => {
      const mutationDef = generate as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValue(shipment);

      // Always return a token for by_token queries (simulating perpetual collision)
      mockCtx.db.query.mockImplementation((tableName: string) => {
        if (tableName !== 'tracking_tokens') {
          return createQueryChain([]);
        }

        const mockChain: any = {
          eq: vi.fn().mockReturnThis(),
          collect: vi.fn().mockResolvedValue([]), // by_shipment returns empty
          first: vi.fn().mockResolvedValue(createTestTrackingToken()), // by_token always returns collision
        };

        return {
          withIndex: vi.fn().mockImplementation((_index, fn) => {
            fn(mockChain);
            return mockChain;
          }),
        };
      });

      await expect(
        mutationDef.handler(mockCtx, {
          shipmentId: shipment._id,
          companyId: company._id,
        })
      ).rejects.toThrow('Failed to generate unique token');
    });
  });

  describe('Error Handling', () => {
    it('should throw error when shipment not found', async () => {
      const mutationDef = generate as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValue(null);

      await expect(
        mutationDef.handler(mockCtx, {
          shipmentId: 'ship_nonexistent' as Id<'shipments'>,
          companyId: company._id,
        })
      ).rejects.toThrow('Shipment not found');
    });

    it('should throw error when shipment belongs to different company', async () => {
      const mutationDef = generate as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      const otherCompany = createTestCompany({
        _id: 'comp_other' as Id<'companies'>,
      });

      const otherShipment = createTestShipment({
        companyId: otherCompany._id,
      });

      mockCtx.db.get.mockResolvedValue(otherShipment);

      await expect(
        mutationDef.handler(mockCtx, {
          shipmentId: otherShipment._id,
          companyId: company._id,
        })
      ).rejects.toThrow('does not belong to this company');
    });
  });

  describe('Multiple Tokens for Same Shipment', () => {
    it('should return active token when both active and inactive exist', async () => {
      const mutationDef = generate as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      const activeToken = createTestTrackingToken({
        shipmentId: shipment._id,
        companyId: company._id,
        active: true,
        _id: 'token_active' as Id<'tracking_tokens'>,
      });
      const inactiveToken = createTestTrackingToken({
        shipmentId: shipment._id,
        companyId: company._id,
        active: false,
        _id: 'token_inactive' as Id<'tracking_tokens'>,
      });

      mockCtx.db.get.mockResolvedValue(shipment);

      // Mock to handle both by_shipment query
      mockCtx.db.query.mockImplementation((tableName: string) => {
        if (tableName !== 'tracking_tokens') {
          return createQueryChain([]);
        }

        const mockChain: any = {
          eq: vi.fn().mockReturnThis(),
          collect: vi.fn().mockResolvedValue([activeToken, inactiveToken]), // by_shipment returns both
        };

        return {
          withIndex: vi.fn().mockImplementation((_index, fn) => {
            fn(mockChain);
            return mockChain;
          }),
        };
      });

      const result = await mutationDef.handler(mockCtx, {
        shipmentId: shipment._id,
        companyId: company._id,
      });

      expect(result).toMatchObject({
        token: activeToken.token,
        isNew: false,
      });
    });

    it('should create new token when only inactive tokens exist', async () => {
      const mutationDef = generate as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      const inactiveToken = createTestTrackingToken({
        shipmentId: shipment._id,
        companyId: company._id,
        active: false,
      });

      mockCtx.db.get.mockResolvedValue(shipment);
      mockCtx.db.insert.mockResolvedValue('token_new_id' as Id<'tracking_tokens'>);

      // Mock to handle both by_shipment and by_token queries
      mockCtx.db.query.mockImplementation((tableName: string) => {
        if (tableName !== 'tracking_tokens') {
          return createQueryChain([]);
        }

        const mockChain: any = {
          eq: vi.fn().mockReturnThis(),
          collect: vi.fn().mockResolvedValue([inactiveToken]), // by_shipment returns inactive token
          first: vi.fn().mockResolvedValue(undefined), // by_token returns no collision
        };

        return {
          withIndex: vi.fn().mockImplementation((_index, fn) => {
            fn(mockChain);
            return mockChain;
          }),
        };
      });

      const result = await mutationDef.handler(mockCtx, {
        shipmentId: shipment._id,
        companyId: company._id,
      });

      expect(result).toHaveProperty('isNew', true);
      expect(mockCtx.db.insert).toHaveBeenCalled();
    });
  });
});

describe('Tracking Tokens Mutations - revoke', () => {
  let mockCtx: MockConvexContext;
  let company: Doc<'companies'>;
  let trackingToken: Doc<'tracking_tokens'>;

  beforeEach(() => {
    company = createTestCompany();
    trackingToken = createTestTrackingToken({
      companyId: company._id,
      active: true,
    });
    mockCtx = mockConvexContext();
  });

  describe('Successful Token Revocation', () => {
    it('should deactivate active token', async () => {
      const mutationDef = revoke as unknown as {
        handler: (ctx: MockConvexContext, args: { tokenId: Id<'tracking_tokens'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValue(trackingToken);

      const result = await mutationDef.handler(mockCtx, {
        tokenId: trackingToken._id,
        companyId: company._id,
      });

      expect(result).toMatchObject({ success: true });
      expect(mockCtx.db.patch).toHaveBeenCalledWith(
        trackingToken._id,
        { active: false }
      );
    });

    it('should allow revoking already inactive token', async () => {
      const mutationDef = revoke as unknown as {
        handler: (ctx: MockConvexContext, args: { tokenId: Id<'tracking_tokens'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      const inactiveToken = createTestTrackingToken({
        active: false,
      });

      mockCtx.db.get.mockResolvedValue(inactiveToken);

      const result = await mutationDef.handler(mockCtx, {
        tokenId: inactiveToken._id,
        companyId: company._id,
      });

      expect(result).toMatchObject({ success: true });
    });
  });

  describe('Access Control', () => {
    it('should verify token belongs to company', async () => {
      const mutationDef = revoke as unknown as {
        handler: (ctx: MockConvexContext, args: { tokenId: Id<'tracking_tokens'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      const otherCompany = createTestCompany({
        _id: 'comp_other' as Id<'companies'>,
      });

      const otherToken = createTestTrackingToken({
        companyId: otherCompany._id,
      });

      mockCtx.db.get.mockResolvedValue(otherToken);

      await expect(
        mutationDef.handler(mockCtx, {
          tokenId: otherToken._id,
          companyId: company._id,
        })
      ).rejects.toThrow('does not belong to this company');
    });

    it('should not revoke tokens from other companies', async () => {
      const mutationDef = revoke as unknown as {
        handler: (ctx: MockConvexContext, args: { tokenId: Id<'tracking_tokens'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      const otherCompany = createTestCompany({
        _id: 'comp_other' as Id<'companies'>,
      });

      const otherToken = createTestTrackingToken({
        companyId: otherCompany._id,
        active: true,
      });

      mockCtx.db.get.mockResolvedValue(otherToken);

      await expect(
        mutationDef.handler(mockCtx, {
          tokenId: otherToken._id,
          companyId: company._id,
        })
      ).rejects.toThrow();

      expect(mockCtx.db.patch).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should throw error when token not found', async () => {
      const mutationDef = revoke as unknown as {
        handler: (ctx: MockConvexContext, args: { tokenId: Id<'tracking_tokens'>; companyId: Id<'companies'> }) => Promise<unknown>;
      };

      mockCtx.db.get.mockResolvedValue(null);

      await expect(
        mutationDef.handler(mockCtx, {
          tokenId: 'token_nonexistent' as Id<'tracking_tokens'>,
          companyId: company._id,
        })
      ).rejects.toThrow('Tracking token not found');
    });
  });
});

describe('Tracking Token Format Validation', () => {
  it('should generate tokens with correct prefix', async () => {
    const mockCtx = mockConvexContext();
    const company = createTestCompany();
    const customer = createTestCustomer({ companyId: company._id });
    const shipment = createTestShipment({
      companyId: company._id,
      customerId: customer._id,
    });

    const mutationDef = generate as unknown as {
      handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
    };

    mockCtx.db.get.mockResolvedValue(shipment);
    mockCtx.db.query.mockReturnValue(
      createQueryChain<Doc<'tracking_tokens'>>([])
    );
    mockCtx.db.insert.mockResolvedValue('token_new_id' as Id<'tracking_tokens'>);

    const result = await mutationDef.handler(mockCtx, {
      shipmentId: shipment._id,
      companyId: company._id,
    }) as { token: string };

    expect(result.token.slice(0, 4)).toBe('NXS-');
  });

  it('should generate tokens with correct length (13 chars total)', async () => {
    const mockCtx = mockConvexContext();
    const company = createTestCompany();
    const customer = createTestCustomer({ companyId: company._id });
    const shipment = createTestShipment({
      companyId: company._id,
      customerId: customer._id,
    });

    const mutationDef = generate as unknown as {
      handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
    };

    mockCtx.db.get.mockResolvedValue(shipment);
    mockCtx.db.query.mockReturnValue(
      createQueryChain<Doc<'tracking_tokens'>>([])
    );
    mockCtx.db.insert.mockResolvedValue('token_new_id' as Id<'tracking_tokens'>);

    const result = await mutationDef.handler(mockCtx, {
      shipmentId: shipment._id,
      companyId: company._id,
    }) as { token: string };

    expect(result.token).toHaveLength(13); // NXS- + 9 chars
  });

  it('should generate tokens using only valid charset', async () => {
    const mockCtx = mockConvexContext();
    const company = createTestCompany();
    const customer = createTestCustomer({ companyId: company._id });
    const shipment = createTestShipment({
      companyId: company._id,
      customerId: customer._id,
    });

    const mutationDef = generate as unknown as {
      handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
    };

    mockCtx.db.get.mockResolvedValue(shipment);
    mockCtx.db.query.mockReturnValue(
      createQueryChain<Doc<'tracking_tokens'>>([])
    );
    mockCtx.db.insert.mockResolvedValue('token_new_id' as Id<'tracking_tokens'>);

    const result = await mutationDef.handler(mockCtx, {
      shipmentId: shipment._id,
      companyId: company._id,
    }) as { token: string };

    const validChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const tokenPart = result.token.slice(4); // Remove NXS-

    for (const char of tokenPart) {
      expect(validChars).toContain(char);
    }
  });

  it('should exclude confusing characters (I, O, 0, 1)', async () => {
    const mockCtx = mockConvexContext();
    const company = createTestCompany();
    const customer = createTestCustomer({ companyId: company._id });
    const shipment = createTestShipment({
      companyId: company._id,
      customerId: customer._id,
    });

    const mutationDef = generate as unknown as {
      handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'>; companyId: Id<'companies'> }) => Promise<unknown>;
    };

    mockCtx.db.get.mockResolvedValue(shipment);
    mockCtx.db.query.mockReturnValue(
      createQueryChain<Doc<'tracking_tokens'>>([])
    );
    mockCtx.db.insert.mockResolvedValue('token_new_id' as Id<'tracking_tokens'>);

    const result = await mutationDef.handler(mockCtx, {
      shipmentId: shipment._id,
      companyId: company._id,
    }) as { token: string };

    // Generate multiple tokens to verify
    const results: string[] = [];
    for (let i = 0; i < 50; i++) {
      mockCtx.db.query.mockReturnValue(
        createQueryChain<Doc<'tracking_tokens'>>([])
      );
      const r = await mutationDef.handler(mockCtx, {
        shipmentId: shipment._id,
        companyId: company._id,
      }) as { token: string };
      results.push(r.token);
    }

    const allTokens = results.join('');
    expect(allTokens).not.toContain('I');
    expect(allTokens).not.toContain('O');
    expect(allTokens).not.toContain('0');
    expect(allTokens).not.toContain('1');
  });
});
