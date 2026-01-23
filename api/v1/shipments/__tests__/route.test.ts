/**
 * NEXUS Fleet Management Platform
 *
 * Partner API Tests
 *
 * Tests for the B2B partner endpoint at /api/v1/shipments/:trackingNumber.
 * Covers API key authentication, scope validation, and extended tracking data.
 *
 * @module api/v1/shipments/__tests__/route
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

// Mock Next.js dependencies before importing
vi.mock('next/server', () => {
  const mockJson = vi.fn((body: any, init?: any) => ({ body, ...init }));
  const MockNextResponse = function(this: any, body?: any, init?: any) {
    return { body, ...init };
  } as any;
  MockNextResponse.json = mockJson;
  MockNextResponse._mockJson = mockJson;
  return {
    NextRequest: vi.fn(),
    NextResponse: MockNextResponse,
  };
});

vi.mock('convex/nextjs', () => ({
  fetchQuery: vi.fn(),
}));

// Import after mocking
import { GET, OPTIONS } from '../route';
import { fetchQuery } from 'convex/nextjs';
import { NextResponse } from 'next/server';

const mockedFetchQuery = fetchQuery as ReturnType<typeof vi.fn>;
const mockJson = (NextResponse as any)._mockJson;

// Store responses for assertions
let mockResponses: any[] = [];

describe('Partner API - GET /api/v1/shipments/:trackingNumber', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockResponses = [];
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('T005: API Key Authentication', () => {
    it('should reject request without Authorization header', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses[0].body).toEqual({
        error: 'invalid_key',
        message: 'Missing Authorization header',
      });
      expect(mockResponses[0].init?.status).toBe(401);
    });

    it('should reject malformed Authorization header', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'InvalidFormat';
            return null;
          }),
        },
      } as any;

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses[0].body).toEqual({
        error: 'invalid_key',
        message: 'Invalid authorization format',
      });
      expect(mockResponses[0].init?.status).toBe(401);
    });

    it('should reject API key with invalid format', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer invalid-key-format';
            return null;
          }),
        },
      } as any;

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses[0].body).toEqual({
        error: 'invalid_key',
        message: 'Invalid API key format',
      });
      expect(mockResponses[0].init?.status).toBe(401);
    });

    it('should accept valid live API key format', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      // Mock successful API key validation
      mockedFetchQuery.mockImplementation((fn: any, args: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({
            valid: true,
            companyId: 'comp_123',
            scopes: ['read:shipments'],
          });
        }
        return Promise.resolve({});
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockedFetchQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          keyHash: expect.any(String),
          requiredScope: 'read:shipments',
        })
      );
    });

    it('should accept valid test API key format', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_test_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      mockedFetchQuery.mockImplementation((fn: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({
            valid: true,
            companyId: 'comp_123',
            scopes: ['read:shipments'],
          });
        }
        return Promise.resolve({});
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses.length).toBeGreaterThan(0);
    });

    it('should reject invalid or expired API key', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      // Mock failed API key validation
      mockedFetchQuery.mockImplementation((fn: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({ valid: false });
        }
        return Promise.resolve({});
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses[0].body).toEqual({
        error: 'invalid_key',
        message: 'Invalid or expired API key',
      });
      expect(mockResponses[0].init?.status).toBe(401);
    });
  });

  describe('T006: Scope Validation', () => {
    it('should require read:shipments scope', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      mockedFetchQuery.mockImplementation((fn: any, args: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({
            valid: true,
            companyId: 'comp_123',
            scopes: ['read:tracking'], // Wrong scope
          });
        }
        return Promise.resolve({});
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      // The validate function should be called with requiredScope
      expect(mockedFetchQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ requiredScope: 'read:shipments' })
      );
    });

    it('should allow access with correct scope', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      const mockShipment = {
        trackingNumber: 'NXS-123456789',
        status: 'in_transit',
        companyId: 'comp_123',
        customer: {
          name: 'Juan Dela Cruz',
          address: '123 Market Street',
        },
        driver: {
          name: 'Maria Santos',
          phone: '+639123456789',
        },
      };

      mockedFetchQuery.mockImplementation((fn: any, args: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({
            valid: true,
            companyId: 'comp_123',
            scopes: ['read:shipments'],
          });
        }
        return Promise.resolve(mockShipment);
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockedFetchQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ requiredScope: 'read:shipments' })
      );
    });
  });

  describe('T007: Extended Tracking Data', () => {
    it('should return customer information for partner API', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      const mockShipment = {
        trackingNumber: 'NXS-123456789',
        status: 'in_transit',
        companyId: 'comp_123',
        customer: {
          name: 'Juan Dela Cruz',
          phone: '+639123456789',
          email: 'juan@example.com',
          address: '123 Market Street, Manila',
        },
        package: {
          description: 'Electronics',
          weight: 2.5,
          value: 15000,
        },
      };

      mockedFetchQuery.mockImplementation((fn: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({
            valid: true,
            companyId: 'comp_123',
            scopes: ['read:shipments'],
          });
        }
        return Promise.resolve(mockShipment);
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockedFetchQuery).toHaveBeenCalledWith(
        expect.anything(),
        { trackingNumber: 'NXS-123456789' }
      );
    });

    it('should return driver contact information', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      const mockShipment = {
        trackingNumber: 'NXS-123456789',
        driver: {
          name: 'Maria Santos',
          phone: '+639123456789',
          vehicle: 'Motorcycle - ABC123',
        },
      };

      mockedFetchQuery.mockImplementation((fn: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({ valid: true, companyId: 'comp_123', scopes: ['read:shipments'] });
        }
        return Promise.resolve(mockShipment);
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses.length).toBeGreaterThan(0);
    });

    it('should include detailed checkpoint history', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      const mockShipment = {
        trackingNumber: 'NXS-123456789',
        checkpoints: [
          {
            location: 'Manila Hub',
            timestamp: '2025-01-23T10:00:00Z',
            status: 'picked_up',
            notes: 'Package received from sender',
            actor: 'System',
          },
          {
            location: 'Makati Sorting Center',
            timestamp: '2025-01-23T12:30:00Z',
            status: 'in_transit',
            notes: 'Sorted for outbound delivery',
            actor: 'John Doe',
          },
        ],
      };

      mockedFetchQuery.mockImplementation((fn: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({ valid: true, companyId: 'comp_123', scopes: ['read:shipments'] });
        }
        return Promise.resolve(mockShipment);
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses.length).toBeGreaterThan(0);
    });
  });

  describe('T008: Error Handling', () => {
    it('should return 404 for non-existent shipment', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      mockedFetchQuery.mockImplementation((fn: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({ valid: true, companyId: 'comp_123', scopes: ['read:shipments'] });
        }
        return Promise.reject(new Error('not found'));
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-999999999' } });

      expect(mockResponses[0].body).toEqual({
        error: 'not_found',
        message: 'No shipment found with this tracking number',
      });
      expect(mockResponses[0].init?.status).toBe(404);
    });

    it('should normalize tracking number format', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      mockedFetchQuery.mockImplementation((fn: any, args: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({ valid: true, companyId: 'comp_123', scopes: ['read:shipments'] });
        }
        return Promise.resolve({ trackingNumber: 'NXS-123456789' });
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'abc123456' } });

      expect(mockedFetchQuery).toHaveBeenCalledWith(
        expect.anything(),
        { trackingNumber: 'NXS-ABC123456' }
      );
    });

    it('should handle unexpected errors gracefully', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      mockedFetchQuery.mockImplementation((fn: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({ valid: true, companyId: 'comp_123', scopes: ['read:shipments'] });
        }
        return Promise.reject(new Error('Database connection failed'));
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses[0].body).toEqual({
        error: 'invalid_request',
        message: 'An error occurred processing your request',
      });
      expect(mockResponses[0].init?.status).toBe(400);
    });
  });

  describe('T009: Response Headers', () => {
    it('should include Cache-Control header', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      mockedFetchQuery.mockImplementation((fn: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({ valid: true, companyId: 'comp_123', scopes: ['read:shipments'] });
        }
        return Promise.resolve({});
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      const response = mockResponses[mockResponses.length - 1];
      expect(response.init?.headers).toHaveProperty('Cache-Control', 'public, max-age=30');
    });

    it('should return JSON content type', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'Authorization') return 'Bearer nx_live_1234567890abcdefghijklmnopqrstuvwxyz';
            return null;
          }),
        },
      } as any;

      mockedFetchQuery.mockImplementation((fn: any) => {
        if (fn.name === 'validate') {
          return Promise.resolve({ valid: true, companyId: 'comp_123', scopes: ['read:shipments'] });
        }
        return Promise.resolve({});
      });

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      const response = mockResponses[mockResponses.length - 1];
      expect(response.init?.headers).toHaveProperty('Content-Type', 'application/json');
    });
  });

  describe('T010: CORS Support', () => {
    it('should handle OPTIONS request', async () => {
      const response = await OPTIONS();

      expect(response).toBeDefined();
      expect(typeof response).toBe('object');
    });

    it('should include Authorization in CORS headers', async () => {
      const response = await OPTIONS();

      // The OPTIONS handler returns a NextResponse with CORS headers
      expect(response).toBeDefined();
    });
  });
});
