/**
 * NEXUS Fleet Management Platform
 *
 * API Keys Mutations Tests
 *
 * Tests API key creation, validation, revocation, and listing.
 * Ensures proper hashing, scoping, and security measures.
 *
 * @module convex/api_keys/__tests__/mutations
 */

import { describe, expect, it, beforeEach, vi, afterEach } from 'vitest';
import { mockConvexContext } from '../../__tests__/testHelpers';
import type { Id } from '../../_generated/dataModel';
import { create, revoke, updateLastUsed, list, get, validate, API_SCOPES } from '../mutations';

// Helper to access handler from Convex query/mutation default exports
const h = <T,>(q: { handler: T }): T => q.handler;

// Mock crypto.getRandomValues for predictable key generation
const mockRandomValues = new Uint8Array(32);
for (let i = 0; i < 32; i++) {
  mockRandomValues[i] = i; // Predictable values
}

describe('API Keys Mutations', () => {
  let mockCtx: ReturnType<typeof mockConvexContext>;
  let mockCompanyId: Id<'companies'>;

  beforeEach(() => {
    mockCtx = mockConvexContext();
    mockCompanyId = 'comp_test_123' as Id<'companies'>;
    vi.clearAllMocks();

    // Setup crypto mock
    vi.stubGlobal('crypto', {
      getRandomValues: vi.fn((arr: Uint8Array) => {
        arr.set(mockRandomValues.slice(0, arr.length));
        return arr;
      }),
      subtle: {
        digest: vi.fn().mockResolvedValue(
          new Uint8Array(32).map(() => 0) // Mock hash
        ),
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('create', () => {
    it('should create a new API key with valid scopes', async () => {
      const mockKeyId = 'key_test_456' as Id<'api_keys'>;
      mockCtx.db.insert = vi.fn().mockResolvedValue(mockKeyId);

      const result = await h(create)(mockCtx as any, {
        companyId: mockCompanyId,
        name: 'Test Key',
        scopes: [API_SCOPES.READ_TRACKING],
        createdBy: 'user_123',
      });

      expect(result).toHaveProperty('keyId', mockKeyId);
      expect(result).toHaveProperty('key');
      expect(result.key).toMatch(/^nx_live_/);
      expect(result).toHaveProperty('prefix');
      expect(result).toHaveProperty('scopes');
      expect(result.scopes).toEqual([API_SCOPES.READ_TRACKING]);
      expect(mockCtx.db.insert).toHaveBeenCalledWith('api_keys', expect.objectContaining({
        companyId: mockCompanyId,
        name: 'Test Key',
        active: true,
      }));
    });

    it('should create API key with multiple scopes', async () => {
      const mockKeyId = 'key_test_789' as Id<'api_keys'>;
      mockCtx.db.insert = vi.fn().mockResolvedValue(mockKeyId);

      const result = await h(create)(mockCtx as any, {
        companyId: mockCompanyId,
        name: 'Full Access Key',
        scopes: [
          API_SCOPES.READ_TRACKING,
          API_SCOPES.READ_SHIPMENTS,
          API_SCOPES.WRITE_SHIPMENTS,
        ],
        createdBy: 'user_123',
      });

      expect(result.scopes).toHaveLength(3);
      expect(result.scopes).toContain(API_SCOPES.READ_TRACKING);
      expect(result.scopes).toContain(API_SCOPES.READ_SHIPMENTS);
      expect(result.scopes).toContain(API_SCOPES.WRITE_SHIPMENTS);
    });

    it('should create API key with expiration date', async () => {
      const mockKeyId = 'key_test_exp' as Id<'api_keys'>;
      mockCtx.db.insert = vi.fn().mockResolvedValue(mockKeyId);

      const expiresInDays = 30;
      const result = await h(create)(mockCtx as any, {
        companyId: mockCompanyId,
        name: 'Expiring Key',
        scopes: [API_SCOPES.READ_TRACKING],
        expiresInDays,
        createdBy: 'user_123',
      });

      expect(result).toHaveProperty('expiresAt');
      expect(result.expiresAt).toBeGreaterThan(Date.now());
      expect(result.expiresAt).toBeLessThan(Date.now() + (expiresInDays + 1) * 24 * 60 * 60 * 1000);
    });

    it('should create API key without expiration when expiresInDays is not provided', async () => {
      const mockKeyId = 'key_test_never' as Id<'api_keys'>;
      mockCtx.db.insert = vi.fn().mockResolvedValue(mockKeyId);

      const result = await h(create)(mockCtx as any, {
        companyId: mockCompanyId,
        name: 'Permanent Key',
        scopes: [API_SCOPES.READ_TRACKING],
        createdBy: 'user_123',
      });

      expect(result.expiresAt).toBeUndefined();
    });

    it('should throw error for invalid scope', async () => {
      await expect(
        h(create)(mockCtx as any, {
          companyId: mockCompanyId,
          name: 'Invalid Scope Key',
          scopes: ['invalid:scope' as any],
          createdBy: 'user_123',
        })
      ).rejects.toThrow('Invalid scope: invalid:scope');
    });

    it('should throw error for empty scopes array', async () => {
      await expect(
        h(create)(mockCtx as any, {
          companyId: mockCompanyId,
          name: 'Empty Scopes Key',
          scopes: [],
          createdBy: 'user_123',
        })
      ).rejects.toThrow(); // Validation should fail
    });

    it('should generate unique key prefixes', async () => {
      const mockKeyId = 'key_test_prefix' as Id<'api_keys'>;
      mockCtx.db.insert = vi.fn().mockResolvedValue(mockKeyId);

      const result1 = await h(create)(mockCtx as any, {
        companyId: mockCompanyId,
        name: 'Key 1',
        scopes: [API_SCOPES.READ_TRACKING],
        createdBy: 'user_123',
      });

      // Generate a second key with different random values
      for (let i = 0; i < 32; i++) {
        mockRandomValues[i] = i + 1; // Change random values
      }

      const result2 = await h(create)(mockCtx as any, {
        companyId: mockCompanyId,
        name: 'Key 2',
        scopes: [API_SCOPES.READ_TRACKING],
        createdBy: 'user_123',
      });

      expect(result1.key).not.toBe(result2.key);
    });
  });

  describe('revoke', () => {
    it('should revoke an active API key', async () => {
      const mockKeyId = 'key_test_revoke' as Id<'api_keys'>;
      const existingKey = {
        _id: mockKeyId,
        companyId: mockCompanyId,
        name: 'Test Key',
        keyHash: 'hash123',
        keyPrefix: 'nx_live_abcd',
        scopes: [API_SCOPES.READ_TRACKING],
        active: true,
        createdAt: Date.now(),
      };
      mockCtx.db.get = vi.fn().mockResolvedValue(existingKey);
      mockCtx.db.patch = vi.fn().mockResolvedValue(undefined);

      const result = await h(revoke)(mockCtx as any, {
        keyId: mockKeyId,
        companyId: mockCompanyId,
      });

      expect(result).toEqual({ success: true });
      expect(mockCtx.db.patch).toHaveBeenCalledWith(mockKeyId, { active: false });
    });

    it('should throw error when revoking non-existent key', async () => {
      mockCtx.db.get = vi.fn().mockResolvedValue(null);

      await expect(
        h(revoke)(mockCtx as any, {
          keyId: 'key_does_not_exist' as Id<'api_keys'>,
          companyId: mockCompanyId,
        })
      ).rejects.toThrow('API key not found');
    });

    it('should throw error when key belongs to different company', async () => {
      const mockKeyId = 'key_test_other' as Id<'api_keys'>;
      const otherCompanyId = 'comp_other_456' as Id<'companies'>;
      const existingKey = {
        _id: mockKeyId,
        companyId: otherCompanyId,
        name: 'Other Company Key',
        keyHash: 'hash456',
        keyPrefix: 'nx_live_efgh',
        scopes: [API_SCOPES.READ_TRACKING],
        active: true,
        createdAt: Date.now(),
      };
      mockCtx.db.get = vi.fn().mockResolvedValue(existingKey);

      await expect(
        h(revoke)(mockCtx as any, {
          keyId: mockKeyId,
          companyId: mockCompanyId,
        })
      ).rejects.toThrow('API key does not belong to this company');
    });

    it('should handle double revocation gracefully', async () => {
      const mockKeyId = 'key_test_double' as Id<'api_keys'>;
      const existingKey = {
        _id: mockKeyId,
        companyId: mockCompanyId,
        name: 'Already Revoked',
        keyHash: 'hash789',
        keyPrefix: 'nx_live_ijkl',
        scopes: [API_SCOPES.READ_TRACKING],
        active: false, // Already inactive
        createdAt: Date.now(),
      };
      mockCtx.db.get = vi.fn().mockResolvedValue(existingKey);
      mockCtx.db.patch = vi.fn().mockResolvedValue(undefined);

      const result = await h(revoke)(mockCtx as any, {
        keyId: mockKeyId,
        companyId: mockCompanyId,
      });

      expect(result).toEqual({ success: true });
      expect(mockCtx.db.patch).toHaveBeenCalledWith(mockKeyId, { active: false });
    });
  });

  describe('updateLastUsed', () => {
    it('should update last used timestamp for valid key', async () => {
      const mockKeyId = 'key_test_used' as Id<'api_keys'>;
      const existingKey = {
        _id: mockKeyId,
        companyId: mockCompanyId,
        keyHash: 'hash_used',
        keyPrefix: 'nx_live_used',
        scopes: [API_SCOPES.READ_TRACKING],
        active: true,
        createdAt: Date.now(),
      };
      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(existingKey),
        }),
      });
      mockCtx.db.patch = vi.fn().mockResolvedValue(undefined);

      const result = await h(updateLastUsed)(mockCtx as any, {
        keyHash: 'hash_used',
      });

      expect(result).toEqual({ success: true });
      expect(mockCtx.db.patch).toHaveBeenCalledWith(mockKeyId, {
        lastUsedAt: expect.any(Number),
      });
    });

    it('should handle non-existent key gracefully in updateLastUsed', async () => {
      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(null),
        }),
      });

      const result = await h(updateLastUsed)(mockCtx as any, {
        keyHash: 'nonexistent_hash',
      });

      expect(result).toEqual({ success: true });
      expect(mockCtx.db.patch).not.toHaveBeenCalled();
    });
  });
});

describe('API Keys Queries', () => {
  let mockCtx: ReturnType<typeof mockConvexContext>;
  let mockCompanyId: Id<'companies'>;

  beforeEach(() => {
    mockCtx = mockConvexContext();
    mockCompanyId = 'comp_test_query' as Id<'companies'>;
    vi.clearAllMocks();
  });

  describe('list', () => {
    it('should list active API keys for a company', async () => {
      const mockKeys = [
        {
          _id: 'key_1' as Id<'api_keys'>,
          companyId: mockCompanyId,
          name: 'Key 1',
          keyHash: 'hash1',
          keyPrefix: 'nx_live_aaa1',
          scopes: [API_SCOPES.READ_TRACKING],
          active: true,
          createdAt: Date.now(),
        },
        {
          _id: 'key_2' as Id<'api_keys'>,
          companyId: mockCompanyId,
          name: 'Key 2',
          keyHash: 'hash2',
          keyPrefix: 'nx_live_bbb2',
          scopes: [API_SCOPES.READ_SHIPMENTS],
          active: true,
          createdAt: Date.now(),
        },
      ];

      const mockQueryBuilder = {
        eq: vi.fn().mockReturnThis(),
        collect: vi.fn().mockResolvedValue(mockKeys),
      };

      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue(mockQueryBuilder),
      });

      const result = await h(list)(mockCtx as any, {
        companyId: mockCompanyId,
      });

      expect(result).toHaveLength(2);
      expect(result[0]).toHaveProperty('id', 'key_1');
      expect(result[0]).toHaveProperty('name', 'Key 1');
      expect(result[0]).toHaveProperty('keyPrefix', 'nx_live_aaa1');
      expect(result[0]).not.toHaveProperty('keyHash');
      expect(result[0]).not.toHaveProperty('key');
    });

    it('should include inactive keys when requested', async () => {
      const mockKeys = [
        {
          _id: 'key_1' as Id<'api_keys'>,
          companyId: mockCompanyId,
          name: 'Active Key',
          keyHash: 'hash1',
          keyPrefix: 'nx_live_aaa1',
          scopes: [API_SCOPES.READ_TRACKING],
          active: true,
          createdAt: Date.now(),
        },
        {
          _id: 'key_2' as Id<'api_keys'>,
          companyId: mockCompanyId,
          name: 'Revoked Key',
          keyHash: 'hash2',
          keyPrefix: 'nx_live_bbb2',
          scopes: [API_SCOPES.READ_SHIPMENTS],
          active: false,
          createdAt: Date.now(),
        },
      ];

      const mockQueryBuilder = {
        eq: vi.fn().mockReturnThis(),
        collect: vi.fn().mockResolvedValue(mockKeys),
      };

      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue(mockQueryBuilder),
      });

      const result = await h(list)(mockCtx as any, {
        companyId: mockCompanyId,
        includeInactive: true,
      });

      expect(result).toHaveLength(2);
      expect(result.some((k) => k.name === 'Revoked Key')).toBe(true);
    });

    it('should exclude inactive keys by default', async () => {
      const mockKeys = [
        {
          _id: 'key_1' as Id<'api_keys'>,
          companyId: mockCompanyId,
          name: 'Active Key',
          keyHash: 'hash1',
          keyPrefix: 'nx_live_aaa1',
          scopes: [API_SCOPES.READ_TRACKING],
          active: true,
          createdAt: Date.now(),
        },
        {
          _id: 'key_2' as Id<'api_keys'>,
          companyId: mockCompanyId,
          name: 'Revoked Key',
          keyHash: 'hash2',
          keyPrefix: 'nx_live_bbb2',
          scopes: [API_SCOPES.READ_SHIPMENTS],
          active: false,
          createdAt: Date.now(),
        },
      ];

      const mockQueryBuilder = {
        eq: vi.fn().mockReturnThis(),
        collect: vi.fn().mockResolvedValue(mockKeys),
      };

      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue(mockQueryBuilder),
      });

      const result = await h(list)(mockCtx as any, {
        companyId: mockCompanyId,
      });

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Active Key');
    });
  });

  describe('get', () => {
    it('should return API key by ID', async () => {
      const mockKeyId = 'key_get_test' as Id<'api_keys'>;
      const mockKey = {
        _id: mockKeyId,
        companyId: mockCompanyId,
        name: 'Test Key',
        keyHash: 'hash_get',
        keyPrefix: 'nx_live_get',
        scopes: [API_SCOPES.READ_TRACKING],
        active: true,
        createdAt: Date.now(),
      };

      mockCtx.db.get = vi.fn().mockResolvedValue(mockKey);

      const result = await h(get)(mockCtx as any, {
        keyId: mockKeyId,
        companyId: mockCompanyId,
      });

      expect(result).not.toBeNull();
      expect(result).toHaveProperty('id', mockKeyId);
      expect(result).toHaveProperty('name', 'Test Key');
      expect(result).not.toHaveProperty('keyHash');
    });

    it('should return null for non-existent key', async () => {
      mockCtx.db.get = vi.fn().mockResolvedValue(null);

      const result = await h(get)(mockCtx as any, {
        keyId: 'key_does_not_exist' as Id<'api_keys'>,
        companyId: mockCompanyId,
      });

      expect(result).toBeNull();
    });

    it('should return null for key from different company', async () => {
      const mockKeyId = 'key_other_company' as Id<'api_keys'>;
      const otherCompanyId = 'comp_other' as Id<'companies'>;
      const mockKey = {
        _id: mockKeyId,
        companyId: otherCompanyId,
        name: 'Other Company Key',
        keyHash: 'hash_other',
        keyPrefix: 'nx_live_other',
        scopes: [API_SCOPES.READ_TRACKING],
        active: true,
        createdAt: Date.now(),
      };

      mockCtx.db.get = vi.fn().mockResolvedValue(mockKey);

      const result = await h(get)(mockCtx as any, {
        keyId: mockKeyId,
        companyId: mockCompanyId,
      });

      expect(result).toBeNull();
    });
  });

  describe('validate', () => {
    it('should validate a valid active API key', async () => {
      const mockKeyId = 'key_valid' as Id<'api_keys'>;
      const mockKey = {
        _id: mockKeyId,
        companyId: mockCompanyId,
        name: 'Valid Key',
        keyHash: 'hash_valid',
        keyPrefix: 'nx_live_valid',
        scopes: [API_SCOPES.READ_TRACKING],
        active: true,
        createdAt: Date.now(),
      };

      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(mockKey),
        }),
      });
      mockCtx.db.patch = vi.fn().mockResolvedValue(undefined);

      const result = await h(validate)(mockCtx as any, {
        keyHash: 'hash_valid',
      });

      expect(result.valid).toBe(true);
      expect(result).toHaveProperty('companyId', mockCompanyId);
      expect(result).toHaveProperty('scopes');
    });

    it('should reject inactive API key', async () => {
      const mockKey = {
        _id: 'key_revoked' as Id<'api_keys'>,
        companyId: mockCompanyId,
        name: 'Revoked Key',
        keyHash: 'hash_revoked',
        keyPrefix: 'nx_live_revoked',
        scopes: [API_SCOPES.READ_TRACKING],
        active: false,
        createdAt: Date.now(),
      };

      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(mockKey),
        }),
      });

      const result = await h(validate)(mockCtx as any, {
        keyHash: 'hash_revoked',
      });

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('revoked');
    });

    it('should reject expired API key', async () => {
      const mockKey = {
        _id: 'key_expired' as Id<'api_keys'>,
        companyId: mockCompanyId,
        name: 'Expired Key',
        keyHash: 'hash_expired',
        keyPrefix: 'nx_live_expired',
        scopes: [API_SCOPES.READ_TRACKING],
        active: true,
        expiresAt: Date.now() - 1000, // Expired 1ms ago
        createdAt: Date.now() - 1000000,
      };

      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(mockKey),
        }),
      });

      const result = await h(validate)(mockCtx as any, {
        keyHash: 'hash_expired',
      });

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('expired');
    });

    it('should reject API key lacking required scope', async () => {
      const mockKey = {
        _id: 'key_noscope' as Id<'api_keys'>,
        companyId: mockCompanyId,
        name: 'No Scope Key',
        keyHash: 'hash_noscope',
        keyPrefix: 'nx_live_noscope',
        scopes: [API_SCOPES.READ_TRACKING],
        active: true,
        createdAt: Date.now(),
      };

      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(mockKey),
        }),
      });

      const result = await h(validate)(mockCtx as any, {
        keyHash: 'hash_noscope',
        requiredScope: API_SCOPES.WRITE_SHIPMENTS,
      });

      expect(result.valid).toBe(false);
      expect(result.reason).toContain('lacks required scope');
    });

    it('should accept API key with required scope', async () => {
      const mockKey = {
        _id: 'key_hasscope' as Id<'api_keys'>,
        companyId: mockCompanyId,
        name: 'Has Scope Key',
        keyHash: 'hash_hasscope',
        keyPrefix: 'nx_live_scope',
        scopes: [
          API_SCOPES.READ_TRACKING,
          API_SCOPES.WRITE_SHIPMENTS,
        ],
        active: true,
        createdAt: Date.now(),
      };

      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(mockKey),
        }),
      });
      mockCtx.db.patch = vi.fn().mockResolvedValue(undefined);

      const result = await h(validate)(mockCtx as any, {
        keyHash: 'hash_hasscope',
        requiredScope: API_SCOPES.WRITE_SHIPMENTS,
      });

      expect(result.valid).toBe(true);
    });

    it('should update last used timestamp on validation', async () => {
      const mockKeyId = 'key_update' as Id<'api_keys'>;
      const mockKey = {
        _id: mockKeyId,
        companyId: mockCompanyId,
        name: 'Update Test Key',
        keyHash: 'hash_update',
        keyPrefix: 'nx_live_update',
        scopes: [API_SCOPES.READ_TRACKING],
        active: true,
        createdAt: Date.now(),
      };

      mockCtx.db.query = vi.fn().mockReturnValue({
        withIndex: vi.fn().mockReturnValue({
          first: vi.fn().mockResolvedValue(mockKey),
        }),
      });
      mockCtx.db.patch = vi.fn().mockResolvedValue(undefined);

      await h(validate)(mockCtx as any, {
        keyHash: 'hash_update',
      });

      expect(mockCtx.db.patch).toHaveBeenCalledWith(mockKeyId, {
        lastUsedAt: expect.any(Number),
      });
    });
  });
});
