/**
 * OpenRouteService API Integration
 *
 * Shared library for Convex functions to interact with OpenRouteService API.
 * This provides a consistent interface for routing, distance calculations,
 * and traffic data retrieval.
 *
 * @module convex/lib/openrouteService
 */

import { v } from 'convex/values';
import { haversineDistance } from '../gps_logs/haversine.js';

// ============================================================================
// CONFIGURATION
// ============================================================================

const OPENROUTE_BASE_URL = 'https://api.openrouteservice.org';
const DIRECTIONS_ENDPOINT = '/v2/directions';

// OpenRouteService free tier: 2,000 requests/day
// Rate limit: 40 requests/minute
const DEFAULT_TIMEOUT_MS = 10000; // 10 seconds
const RATE_LIMIT_DELAY_MS = 1500; // Conservative: 1.5s between requests

// ============================================================================
// TYPES
// ============================================================================

/**
 * GPS coordinate pair
 */
export interface Coordinate {
  lat: number;
  lng: number;
}

/**
 * OpenRouteService API response for directions
 */
export interface ORSRouteResponse {
  routes: ORSRoute[];
  error?: string;
  code?: string;
}

/**
 * Individual route from ORS response
 */
export interface ORSRoute {
  geometry: number[][];
  duration: number; // seconds
  distance: number; // meters
}

/**
 * Route calculation result
 */
export interface RouteResult {
  success: boolean;
  distance?: number; // kilometers
  duration?: number; // minutes
  geometry?: [number, number][]; // polyline coordinates
  error?: string;
}

/**
 * Traffic conditions result
 */
export interface TrafficConditionsResult {
  success: boolean;
  trafficLevel?: 'low' | 'moderate' | 'heavy' | 'severe';
  congestionFactor?: number; // 1.0 = free flow, 2.0 = double normal time
  baseDuration?: number; // minutes without traffic
  currentDuration?: number; // minutes with current traffic
  delayMinutes?: number;
  error?: string;
}

/**
 * Travel profiles supported by OpenRouteService
 */
export type TravelProfile =
  | 'driving-car'
  | 'driving-hgv'
  | 'cycling-regular'
  | 'foot-walking'
  | 'cycling-electric';

// ============================================================================
// VALIDATORS
// ============================================================================

/**
 * Validators for OpenRouteService API arguments
 */
export const CoordinateValidator = v.object({
  lat: v.number(),
  lng: v.number(),
});

export const RouteDistanceInputValidator = v.object({
  origin: CoordinateValidator,
  destination: CoordinateValidator,
  profile: v.optional(
    v.union(
      v.literal('driving-car'),
      v.literal('driving-hgv'),
      v.literal('cycling-regular'),
      v.literal('foot-walking')
    )
  ),
});

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Validates GPS coordinates
 */
export function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !isNaN(lat) &&
    !isNaN(lng)
  );
}

/**
 * Re-export haversineDistance from gps_logs/haversine for convenience
 * This returns { distanceKm, distanceM } - use .distanceM for meters
 */
export { haversineDistance };

// ============================================================================
// API CLIENT
// ============================================================================

/**
 * Rate limiter to prevent hitting API limits
 */
let lastRequestTime = 0;

async function rateLimitDelay(): Promise<void> {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;

  if (timeSinceLastRequest < RATE_LIMIT_DELAY_MS) {
    const delayMs = RATE_LIMIT_DELAY_MS - timeSinceLastRequest;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  lastRequestTime = Date.now();
}

/**
 * Custom error class for OpenRouteService API errors
 */
export class ORSApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public responseData?: unknown
  ) {
    super(message);
    this.name = 'ORSApiError';
  }
}

/**
 * Makes an HTTP request to OpenRouteService API with timeout and error handling
 */
async function orsRequest<T>(
  apiKey: string,
  endpoint: string,
  body: Record<string, unknown>
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    await rateLimitDelay();

    const response = await fetch(`${OPENROUTE_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json, application/geo+json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;

      try {
        const errorData = (await response.json()) as ORSError;
        errorMessage = errorData.message || errorMessage;
      } catch {
        // Use default error message if JSON parsing fails
      }

      throw new ORSApiError(errorMessage, response.status);
    }

    const data = (await response.json()) as T;
    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

interface ORSError {
  error: string;
  code: string;
  message: string;
}

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Calculates route distance, duration, and geometry between two points
 *
 * @param apiKey - OpenRouteService API key
 * @param origin - Starting coordinates
 * @param destination - Ending coordinates
 * @param profile - Travel profile (default: 'driving-car')
 * @returns Route calculation result
 */
export async function calculateRouteDistance(
  apiKey: string,
  origin: Coordinate,
  destination: Coordinate,
  profile: TravelProfile = 'driving-car'
): Promise<RouteResult> {
  try {
    // Validate coordinates
    if (!isValidCoordinate(origin.lat, origin.lng)) {
      throw new Error(`Invalid origin coordinates: ${origin.lat}, ${origin.lng}`);
    }
    if (!isValidCoordinate(destination.lat, destination.lng)) {
      throw new Error(
        `Invalid destination coordinates: ${destination.lat}, ${destination.lng}`
      );
    }

    // Make API request
    const response = await orsRequest<ORSRouteResponse>(
      apiKey,
      `${DIRECTIONS_ENDPOINT}/${profile}`,
      {
        coordinates: [
          [origin.lng, origin.lat],
          [destination.lng, destination.lat],
        ],
        radiuses: [10000, 10000], // 10km search radius for snapping to road network
        instructions: false,
        steps: false,
      }
    );

    // Parse response
    const route = response.routes[0];
    if (!route) {
      throw new Error('No route found between the specified points');
    }

    const distanceKm = route.distance / 1000; // Convert to km
    const durationMinutes = route.duration / 60; // Convert to minutes

    // Decode geometry (encoded polyline) to array of [lng, lat] pairs
    const geometry = route.geometry
      ? route.geometry.map((coord: number[]) => [coord[0], coord[1]] as [number, number])
      : [];

    return {
      success: true,
      distance: Math.round(distanceKm * 100) / 100, // Round to 2 decimals
      duration: Math.round(durationMinutes),
      geometry: geometry,
    };
  } catch (error) {
    console.error('calculateRouteDistance error:', error);

    // Handle specific error cases
    if (error instanceof ORSApiError) {
      if (error.statusCode === 401) {
        return {
          success: false,
          error: 'Invalid OpenRouteService API key. Please check your credentials.',
        };
      }

      if (error.statusCode === 403 || error.statusCode === 429) {
        return {
          success: false,
          error: 'API quota exceeded. OpenRouteService free tier: 2,000 requests/day.',
        };
      }

      if (error.statusCode === 404) {
        return {
          success: false,
          error: 'No route found. Points may be in inaccessible areas (e.g., middle of ocean).',
        };
      }

      if (error.statusCode >= 500) {
        return {
          success: false,
          error: 'OpenRouteService server error. Please try again later.',
        };
      }

      return {
        success: false,
        error: error.message,
      };
    }

    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return {
          success: false,
          error: 'Request timeout. OpenRouteService may be temporarily unavailable.',
        };
      }
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Unknown error calculating route distance',
    };
  }
}

/**
 * Retrieves traffic conditions along a route
 *
 * @param apiKey - OpenRouteService API key
 * @param routeCoordinates - Array of coordinates defining the route
 * @param profile - Travel profile (default: 'driving-car')
 * @returns Traffic conditions result
 */
export async function getTrafficConditions(
  apiKey: string,
  routeCoordinates: Coordinate[],
  profile: TravelProfile = 'driving-car'
): Promise<TrafficConditionsResult> {
  try {
    // Validate all coordinates
    for (let i = 0; i < routeCoordinates.length; i++) {
      const coord = routeCoordinates[i];
      if (!isValidCoordinate(coord.lat, coord.lng)) {
        throw new Error(
          `Invalid coordinates at index ${i}: ${coord.lat}, ${coord.lng}`
        );
      }
    }

    if (routeCoordinates.length < 2) {
      throw new Error('Route must have at least 2 coordinates');
    }

    // Prepare coordinates in OpenRouteService format [lng, lat]
    const coordinates = routeCoordinates.map((coord) => [coord.lng, coord.lat]);

    // Make API request
    const response = await orsRequest<ORSRouteResponse>(
      apiKey,
      `${DIRECTIONS_ENDPOINT}/${profile}`,
      {
        coordinates,
        radiuses: routeCoordinates.map(() => 10000), // 10km search radius
        instructions: false,
        steps: false,
      }
    );

    // Parse response
    const route = response.routes[0];
    if (!route) {
      throw new Error('No route found for the specified coordinates');
    }

    const baseDuration = route.duration; // seconds with current traffic
    const baseDurationMinutes = Math.round(baseDuration / 60);

    // OpenRouteService doesn't provide separate "base" duration without traffic
    // We estimate traffic level based on route properties
    // This is a simplified heuristic
    const distanceKm = route.distance / 1000;
    const avgSpeedKmh = distanceKm / (baseDuration / 3600);

    // Traffic level classification based on average speed
    // Urban driving in Manila: free flow ~30 km/h, congested ~10 km/h
    let trafficLevel: 'low' | 'moderate' | 'heavy' | 'severe';
    let congestionFactor: number;

    if (avgSpeedKmh > 25) {
      trafficLevel = 'low';
      congestionFactor = 1.0;
    } else if (avgSpeedKmh > 18) {
      trafficLevel = 'moderate';
      congestionFactor = 1.3;
    } else if (avgSpeedKmh > 12) {
      trafficLevel = 'heavy';
      congestionFactor = 1.7;
    } else {
      trafficLevel = 'severe';
      congestionFactor = 2.2;
    }

    // Calculate estimated free-flow duration and delay
    const freeFlowDurationMinutes = Math.round(baseDurationMinutes / congestionFactor);
    const delayMinutes = Math.round(baseDurationMinutes - freeFlowDurationMinutes);

    return {
      success: true,
      trafficLevel,
      congestionFactor: Math.round(congestionFactor * 100) / 100,
      baseDuration: freeFlowDurationMinutes,
      currentDuration: baseDurationMinutes,
      delayMinutes: Math.max(0, delayMinutes),
    };
  } catch (error) {
    console.error('getTrafficConditions error:', error);

    // Handle specific error cases
    if (error instanceof ORSApiError) {
      if (error.statusCode === 401) {
        return {
          success: false,
          error: 'Invalid OpenRouteService API key. Please check your credentials.',
        };
      }

      if (error.statusCode === 403 || error.statusCode === 429) {
        return {
          success: false,
          error: 'API quota exceeded. OpenRouteService free tier: 2,000 requests/day.',
        };
      }

      if (error.statusCode === 404) {
        return {
          success: false,
          error: 'No route found. Coordinates may be in inaccessible areas.',
        };
      }

      return {
        success: false,
        error: error.message,
      };
    }

    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return {
          success: false,
          error: 'Request timeout. OpenRouteService may be temporarily unavailable.',
        };
      }
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: false,
      error: 'Unknown error retrieving traffic conditions',
    };
  }
}
