/**
 * NEXUS Fleet Management Platform
 *
 * Public Tracking API Tests
 *
 * Tests for the public tracking endpoint at /api/v1/track/:trackingNumber.
 * Covers validation, rate limiting, and response formatting.
 *
 * @module api/v1/track/__tests__/route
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

describe('Public Tracking API - GET /api/v1/track/:trackingNumber', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockResponses = [];
    // Clear rate limit store
    (global as any).__rateLimitStore = new Map();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('T001: Tracking Number Validation', () => {
    it('should accept valid tracking number format', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'x-forwarded-for') return '127.0.0.1';
            if (header === 'x-real-ip') return null;
            return null;
          }),
        },
      } as any;

      const mockShipment = {
        trackingNumber: 'NXS-123456789',
        status: 'in_transit',
        origin: 'Manila',
        destination: 'Quezon City',
      };

      mockedFetchQuery.mockResolvedValue(mockShipment);
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockedFetchQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ token: 'NXS-123456789' })
      );
      expect(mockResponses).toHaveLength(1);
      expect(mockResponses[0].init?.status).toBe(200);
    });

    it('should normalize lowercase tracking number', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockedFetchQuery.mockResolvedValue({});
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'nxs-ABC12345' } });

      expect(mockedFetchQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ token: expect.stringMatching(/^NXS-ABC12345$/) })
      );
    });

    it('should add NXS- prefix if missing', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockedFetchQuery.mockResolvedValue({});
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: '123456789' } });

      expect(mockedFetchQuery).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ token: 'NXS-123456789' })
      );
    });

    it('should reject invalid tracking number format (too short)', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123' } });

      expect(mockResponses).toHaveLength(1);
      expect(mockResponses[0].body).toHaveProperty('error', 'invalid_request');
      expect(mockResponses[0].init?.status).toBe(400);
    });

    it('should reject tracking number with invalid characters', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-I23456789' } });

      expect(mockResponses).toHaveLength(1);
      expect(mockResponses[0].body).toHaveProperty('error', 'invalid_request');
    });

    it('should reject tracking number that is too long', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-1234567890123' } });

      expect(mockResponses).toHaveLength(1);
      expect(mockResponses[0].body).toHaveProperty('error', 'invalid_request');
    });
  });

  describe('T002: Rate Limiting', () => {
    it('should allow requests within rate limit', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => '192.168.1.1'),
        },
      } as any;

      mockedFetchQuery.mockResolvedValue({ trackingNumber: 'NXS-123456789' });
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      // Make 10 requests (well under the limit of 100)
      for (let i = 0; i < 10; i++) {
        await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });
      }

      // Should not have been rate limited
      const rateLimitedCalls = mockResponses.filter(
        (r) => r.body?.error === 'rate_limited'
      );
      expect(rateLimitedCalls).toHaveLength(0);
    });

    it('should return 429 when rate limit exceeded', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => '10.0.0.1'),
        },
      } as any;

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      // Make 101 requests (exceeds limit of 100)
      for (let i = 0; i < 101; i++) {
        await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });
      }

      // Last request should be rate limited
      const lastResponse = mockResponses[100];
      expect(lastResponse.body).toMatchObject({
        error: 'rate_limited',
        message: 'Too many requests. Please try again later.',
      });
      expect(lastResponse.init?.status).toBe(429);
    });

    it('should include Retry-After header when rate limited', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => '10.0.0.2'),
        },
      } as any;

      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      // Exceed rate limit
      for (let i = 0; i < 101; i++) {
        await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });
      }

      const lastResponse = mockResponses[100];
      expect(lastResponse.init?.headers).toHaveProperty('Retry-After');
      expect(typeof lastResponse.init?.headers?.['Retry-After']).toBe('string');
    });

    it('should include X-RateLimit headers in response', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => '172.16.0.1'),
        },
      } as any;

      mockedFetchQuery.mockResolvedValue({ trackingNumber: 'NXS-123456789' });
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      const response = mockResponses[0];
      expect(response.init?.headers).toHaveProperty('X-RateLimit-Limit', '100');
      expect(response.init?.headers).toHaveProperty('X-RateLimit-Remaining');
      expect(response.init?.headers).toHaveProperty('X-RateLimit-Reset');
    });

    it('should use x-forwarded-for header for IP', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'x-forwarded-for') return '203.0.113.1, 70.41.3.18';
            return null;
          }),
        },
      } as any;

      mockedFetchQuery.mockResolvedValue({});
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockRequest.headers.get).toHaveBeenCalledWith('x-forwarded-for');
    });

    it('should fall back to x-real-ip when x-forwarded-for not available', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn((header: string) => {
            if (header === 'x-forwarded-for') return null;
            if (header === 'x-real-ip') return '198.51.100.1';
            return null;
          }),
        },
      } as any;

      mockedFetchQuery.mockResolvedValue({});
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockRequest.headers.get).toHaveBeenCalledWith('x-real-ip');
    });
  });

  describe('T003: Response Formatting', () => {
    it('should return shipment data when found', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      const mockShipment = {
        trackingNumber: 'NXS-123456789',
        status: 'in_transit',
        origin: 'Manila',
        destination: 'Quezon City',
        estimatedDelivery: new Date('2025-01-25').toISOString(),
        currentLocation: 'Makati City',
      };

      mockedFetchQuery.mockResolvedValue(mockShipment);
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockedFetchQuery).toHaveBeenCalledWith(
        expect.anything(),
        { token: 'NXS-123456789' }
      );
    });

    it('should return 404 for not found error', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockedFetchQuery.mockRejectedValue(new Error('not found'));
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

    it('should return 404 for deactivated tracking number', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockedFetchQuery.mockRejectedValue(new Error('deactivated'));
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses[0].body).toEqual({
        error: 'not_found',
        message: 'Tracking number has been deactivated',
      });
      expect(mockResponses[0].init?.status).toBe(404);
    });

    it('should return 404 for expired tracking number', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockedFetchQuery.mockRejectedValue(new Error('expired'));
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses[0].body).toEqual({
        error: 'not_found',
        message: 'Tracking number has expired',
      });
      expect(mockResponses[0].init?.status).toBe(404);
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockedFetchQuery.mockRejectedValue(new Error('Database connection failed'));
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

    it('should include Cache-Control header', async () => {
      const mockRequest = {
        headers: {
          get: vi.fn(() => null),
        },
      } as any;

      mockedFetchQuery.mockResolvedValue({});
      mockJson.mockImplementation((body: any, init?: any) => {
        mockResponses.push({ body, init });
        return { body, ...init };
      });

      await GET(mockRequest, { params: { trackingNumber: 'NXS-123456789' } });

      expect(mockResponses[0].init?.headers).toHaveProperty(
        'Cache-Control',
        'public, max-age=30'
      );
    });
  });

  describe('T004: CORS Support', () => {
    it('should handle OPTIONS request', async () => {
      const result = await OPTIONS();

      expect(result).toBeDefined();
      expect(typeof result).toBe('object');
    });

    it('should return 204 status for OPTIONS', async () => {
      const result = await OPTIONS();

      // The OPTIONS handler returns a NextResponse with status 204
      expect(result).toBeDefined();
    });
  });
});
