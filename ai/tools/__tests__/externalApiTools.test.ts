/**
 * External API Tools Tests
 *
 * Unit tests for OpenRouteService integration tools
 */

import axios from 'axios';
import { describe, it, expect, beforeAll, vi } from 'vitest';

import {
  calculateRouteDistance,
  checkGeofenceViolation,
  getTrafficConditions,
  batchCalculateRouteDistances,
  validateRouteFeasibility,
} from '../externalApiTools';
import type { Coordinate } from '../externalApiTools';

// Mock axios to avoid actual API calls
vi.mock('axios');

describe('External API Tools', () => {
  beforeAll(() => {
    // Set required environment variables
    process.env.OPENROUTE_API_KEY = 'test-api-key-12345';
  });

  describe('calculateRouteDistance', () => {
    const mockOrigin: Coordinate = { lat: 14.5995, lng: 120.9842 }; // Manila
    const mockDestination: Coordinate = { lat: 14.5654, lng: 121.0185 }; // Makati

    it('should calculate route distance successfully', async () => {
      const mockResponse = {
        data: {
          routes: [
            {
              summary: {
                distance: 8500, // meters
                duration: 1200, // seconds
              },
              geometry: [
                [120.9842, 14.5995],
                [120.9900, 14.5950],
                [121.0185, 14.5654],
              ],
            },
          ],
        },
      };

      vi.mocked(axios.create).mockReturnValue({
        post: vi.fn().mockResolvedValue(mockResponse),
      } as any);

      const result = await calculateRouteDistance({
        origin: mockOrigin,
        destination: mockDestination,
        profile: 'driving-car',
      });

      expect(result.success).toBe(true);
      expect(result.distance).toBe(8.5); // 8.5 km
      expect(result.duration).toBe(20); // 20 minutes
      expect(result.geometry).toBeDefined();
      expect(result.geometry?.length).toBeGreaterThan(0);
    });

    it('should handle invalid API key', async () => {
      const mockError = {
        response: {
          status: 401,
          data: { error: 'Invalid API key' },
        },
      };

      vi.mocked(axios.create).mockReturnValue({
        post: vi.fn().mockRejectedValue(mockError),
      } as any);

      const result = await calculateRouteDistance({
        origin: mockOrigin,
        destination: mockDestination,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid OpenRouteService API key');
    });

    it('should handle quota exceeded', async () => {
      const mockError = {
        response: {
          status: 403,
          data: { error: 'Quota exceeded' },
        },
      };

      vi.mocked(axios.create).mockReturnValue({
        post: vi.fn().mockRejectedValue(mockError),
      } as any);

      const result = await calculateRouteDistance({
        origin: mockOrigin,
        destination: mockDestination,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('API quota exceeded');
    });

    it('should handle invalid coordinates', async () => {
      const result = await calculateRouteDistance({
        origin: { lat: 999, lng: 999 }, // Invalid
        destination: mockDestination,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid origin coordinates');
    });
  });

  describe('checkGeofenceViolation', () => {
    const mockTarget: Coordinate = { lat: 14.5995, lng: 120.9842 };

    it('should detect no violation when within radius', async () => {
      const mockCurrent: Coordinate = { lat: 14.5995, lng: 120.9842 }; // Same location
      const radiusMeters = 100;

      const result = await checkGeofenceViolation({
        targetLocation: mockTarget,
        currentLocation: mockCurrent,
        radiusMeters,
      });

      expect(result.isViolation).toBe(false);
      expect(result.distance).toBe(0);
      expect(result.distanceMeters).toBe(0);
      expect(result.targetRadius).toBe(radiusMeters);
      expect(result.exceedsBy).toBe(0);
    });

    it('should detect violation when outside radius', async () => {
      // ~150 meters away (roughly 0.00135 degrees at Manila's latitude)
      const mockCurrent: Coordinate = { lat: 14.60085, lng: 120.9842 };
      const radiusMeters = 100;

      const result = await checkGeofenceViolation({
        targetLocation: mockTarget,
        currentLocation: mockCurrent,
        radiusMeters,
      });

      expect(result.isViolation).toBe(true);
      expect(result.distance).toBeGreaterThan(radiusMeters);
      expect(result.exceedsBy).toBeGreaterThan(0);
    });

    it('should use default radius of 100m', async () => {
      const mockCurrent: Coordinate = { lat: 14.5995, lng: 120.9842 };

      const result = await checkGeofenceViolation({
        targetLocation: mockTarget,
        currentLocation: mockCurrent,
        // No radius specified
      });

      expect(result.targetRadius).toBe(100); // Default
    });

    it('should handle invalid coordinates', async () => {
      await expect(
        checkGeofenceViolation({
          targetLocation: { lat: 999, lng: 999 },
          currentLocation: mockTarget,
        })
      ).rejects.toThrow('Invalid target coordinates');
    });
  });

  describe('getTrafficConditions', () => {
    const mockRoute: Coordinate[] = [
      { lat: 14.5995, lng: 120.9842 }, // Manila
      { lat: 14.5900, lng: 120.9900 },
      { lat: 14.5654, lng: 121.0185 }, // Makati
    ];

    it('should retrieve traffic conditions successfully', async () => {
      const mockResponse = {
        data: {
          routes: [
            {
              summary: {
                distance: 8500, // meters
                duration: 1800, // seconds (30 minutes - indicates traffic)
              },
            },
          ],
        },
      };

      vi.mocked(axios.create).mockReturnValue({
        post: vi.fn().mockResolvedValue(mockResponse),
      } as any);

      const result = await getTrafficConditions({
        routeCoordinates: mockRoute,
        profile: 'driving-car',
      });

      expect(result.success).toBe(true);
      expect(result.trafficLevel).toBeDefined();
      expect(result.congestionFactor).toBeGreaterThan(0);
      expect(result.currentDuration).toBeDefined();
      expect(result.delayMinutes).toBeDefined();
    });

    it('should classify heavy traffic correctly', async () => {
      // Slow speed: 8.5 km in 30 minutes = 17 km/h
      const mockResponse = {
        data: {
          routes: [
            {
              summary: {
                distance: 8500,
                duration: 1800,
              },
            },
          ],
        },
      };

      vi.mocked(axios.create).mockReturnValue({
        post: vi.fn().mockResolvedValue(mockResponse),
      } as any);

      const result = await getTrafficConditions({
        routeCoordinates: mockRoute,
      });

      expect(result.success).toBe(true);
      expect(result.trafficLevel).toBe('heavy');
      expect(result.congestionFactor).toBeGreaterThan(1.5);
    });

    it('should handle API errors gracefully', async () => {
      const mockError = {
        response: {
          status: 500,
          data: { error: 'Internal server error' },
        },
      };

      vi.mocked(axios.create).mockReturnValue({
        post: vi.fn().mockRejectedValue(mockError),
      } as any);

      const result = await getTrafficConditions({
        routeCoordinates: mockRoute,
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should require at least 2 coordinates', async () => {
      await expect(
        getTrafficConditions({
          routeCoordinates: [{ lat: 14.5995, lng: 120.9842 }],
        })
      ).rejects.toThrow('Route must have at least 2 coordinates');
    });
  });

  describe('Utility Functions', () => {
    describe('batchCalculateRouteDistances', () => {
      it('should calculate multiple route distances', async () => {
        const mockResponse = {
          data: {
            routes: [
              {
                summary: {
                  distance: 5000,
                  duration: 600,
                },
                geometry: [],
              },
            ],
          },
        };

        vi.mocked(axios.create).mockReturnValue({
          post: vi.fn().mockResolvedValue(mockResponse),
        } as any);

        const origins: Coordinate[] = [
          { lat: 14.5995, lng: 120.9842 },
          { lat: 14.6000, lng: 120.9850 },
        ];
        const destinations: Coordinate[] = [
          { lat: 14.5654, lng: 121.0185 },
        ];

        const results = await batchCalculateRouteDistances(origins, destinations);

        expect(results).toHaveLength(2); // 2 origins x 1 destination
        expect(results[0].originIndex).toBe(0);
        expect(results[0].destinationIndex).toBe(0);
        expect(results[1].originIndex).toBe(1);
      });
    });

    describe('validateRouteFeasibility', () => {
      it('should validate route within time constraints', async () => {
        const mockResponse = {
          data: {
            routes: [
              {
                summary: {
                  distance: 10000,
                  duration: 900, // 15 minutes
                },
                geometry: [],
              },
            ],
          },
        };

        vi.mocked(axios.create).mockReturnValue({
          post: vi.fn().mockResolvedValue(mockResponse),
        } as any);

        const route: Coordinate[] = [
          { lat: 14.5995, lng: 120.9842 },
          { lat: 14.5900, lng: 120.9900 },
          { lat: 14.5654, lng: 121.0185 },
        ];

        const result = await validateRouteFeasibility(route, 60); // 60 minutes max

        expect(result.feasible).toBe(true);
        expect(result.duration).toBeDefined();
        expect(result.estimatedDelay).toBeDefined();
      });

      it('should detect infeasible route', async () => {
        const mockResponse = {
          data: {
            routes: [
              {
                summary: {
                  distance: 50000,
                  duration: 5400, // 90 minutes
                },
                geometry: [],
              },
            ],
          },
        };

        vi.mocked(axios.create).mockReturnValue({
          post: vi.fn().mockResolvedValue(mockResponse),
        } as any);

        const route: Coordinate[] = [
          { lat: 14.5995, lng: 120.9842 },
          { lat: 14.5654, lng: 121.0185 },
        ];

        const result = await validateRouteFeasibility(route, 30); // 30 minutes max

        expect(result.feasible).toBe(false);
        expect(result.duration).toBeGreaterThan(30);
      });
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce delay between requests', async () => {
      const mockResponse = {
        data: {
          routes: [
            {
              summary: {
                distance: 5000,
                duration: 600,
              },
              geometry: [],
            },
          ],
        },
      };

      const axiosMock = vi.fn().mockResolvedValue(mockResponse);
      vi.mocked(axios.create).mockReturnValue({
        post: axiosMock,
      } as any);

      const startTime = Date.now();

      // Make two consecutive requests
      await Promise.all([
        calculateRouteDistance({
          origin: { lat: 14.5995, lng: 120.9842 },
          destination: { lat: 14.5654, lng: 121.0185 },
        }),
        calculateRouteDistance({
          origin: { lat: 14.5995, lng: 120.9842 },
          destination: { lat: 14.5654, lng: 121.0185 },
        }),
      ]);

      const elapsed = Date.now() - startTime;

      // Should take at least RATE_LIMIT_DELAY_MS (1500ms) due to rate limiting
      expect(elapsed).toBeGreaterThanOrEqual(1500);
    });
  });

  describe('Error Handling', () => {
    it('should handle network timeouts', async () => {
      const mockError = {
        code: 'ECONNABORTED',
        message: 'Request timeout',
      };

      vi.mocked(axios.create).mockReturnValue({
        post: vi.fn().mockRejectedValue(mockError),
      } as any);

      const result = await calculateRouteDistance({
        origin: { lat: 14.5995, lng: 120.9842 },
        destination: { lat: 14.5654, lng: 121.0185 },
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('timeout');
    });

    it('should retry failed requests', async () => {
      let attempts = 0;
      const mockResponse = {
        data: {
          routes: [
            {
              summary: { distance: 5000, duration: 600 },
              geometry: [],
            },
          ],
        },
      };

      vi.mocked(axios.create).mockReturnValue({
        post: vi.fn().mockImplementation(() => {
          attempts++;
          if (attempts < 2) {
            return Promise.reject(new Error('Temporary failure'));
          }
          return Promise.resolve(mockResponse);
        }),
      } as any);

      const result = await calculateRouteDistance({
        origin: { lat: 14.5995, lng: 120.9842 },
        destination: { lat: 14.5654, lng: 121.0185 },
      });

      expect(result.success).toBe(true);
      expect(attempts).toBe(2); // First attempt failed, retried
    });
  });
});
