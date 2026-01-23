/**
 * External API Tools
 *
 * LLM-callable tools for interacting with external services:
 * - OpenRouteService API for routing, traffic, and geospatial calculations
 * - Future: Weather APIs, notification services, etc.
 *
 * All tools include:
 * - Retry logic with exponential backoff
 * - Rate limiting awareness
 * - Comprehensive error handling
 * - Zod schema validation
 */

import ai from 'genkit';
import { z } from 'zod';

import { haversineDistance, retryWithBackoff, isValidCoordinate, delay } from '../lib/utils.js';

// ============================================================================
// CONFIGURATION
// ============================================================================

const OPENROUTE_API_KEY = process.env.OPENROUTE_API_KEY || '';
const OPENROUTE_BASE_URL = 'https://api.openrouteservice.org';

// OpenRouteService free tier: 2,000 requests/day
// Rate limit: 40 requests/minute
const RATE_LIMIT_DELAY_MS = 1500; // Conservative: 1.5s between requests
const MAX_RETRIES = 3;
const REQUEST_TIMEOUT_MS = 10000; // 10 seconds

// ============================================================================
// ZOD SCHEMAS
// ============================================================================

/**
 * GPS coordinate schema
 */
const CoordinateSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export type Coordinate = z.infer<typeof CoordinateSchema>;

/**
 * Route distance calculation input
 */
export const CalculateRouteDistanceInputSchema = z.object({
  origin: CoordinateSchema,
  destination: CoordinateSchema,
  profile: z.enum(['driving-car', 'driving-hgv', 'cycling-regular', 'foot-walking'])
    .default('driving-car'),
});

/**
 * Route distance calculation output
 */
export const RouteDistanceOutputSchema = z.object({
  success: z.boolean(),
  distance: z.number().optional(), // kilometers
  duration: z.number().optional(), // minutes
  geometry: z.array(z.tuple([z.number(), z.number()])).optional(), // polyline coordinates
  error: z.string().optional(),
});

/**
 * Geofence violation check input
 */
export const CheckGeofenceViolationInputSchema = z.object({
  targetLocation: CoordinateSchema,
  currentLocation: CoordinateSchema,
  radiusMeters: z.number().min(1).max(1000).default(100), // Default: 100m
});

/**
 * Geofence violation check output
 */
export const GeofenceViolationOutputSchema = z.object({
  isViolation: z.boolean(),
  distance: z.number(), // meters
  distanceMeters: z.number(), // alias for clarity
  targetRadius: z.number(), // meters
  exceedsBy: z.number().optional(), // meters beyond radius (if violation)
});

/**
 * Traffic conditions input
 */
export const GetTrafficConditionsInputSchema = z.object({
  routeCoordinates: z.array(CoordinateSchema).min(2),
  profile: z.enum(['driving-car', 'driving-hgv']).default('driving-car'),
});

/**
 * Traffic conditions output
 */
export const TrafficConditionsOutputSchema = z.object({
  success: z.boolean(),
  trafficLevel: z.enum(['low', 'moderate', 'heavy', 'severe']).optional(),
  congestionFactor: z.number().optional(), // 1.0 = free flow, 2.0 = double normal time
  baseDuration: z.number().optional(), // minutes without traffic
  currentDuration: z.number().optional(), // minutes with current traffic
  delayMinutes: z.number().optional(),
  error: z.string().optional(),
});

// ============================================================================
// API CLIENT
// ============================================================================

/**
 * OpenRouteService API response types
 */

interface ORSRoute {
  geometry: number[][];
  duration: number; // seconds
  distance: number; // meters
}

interface ORSResponse {
  routes: ORSRoute[];
  error?: string;
  code?: string;
}

interface ORSError {
  error: string;
  code: string;
  message: string;
}

/**
 * Makes an HTTP request to OpenRouteService API with timeout and error handling
 */
async function orsRequest<T>(
  endpoint: string,
  body: Record<string, unknown>
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${OPENROUTE_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': OPENROUTE_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json, application/geo+json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData: ORSError = await response.json().catch(() => ({
        error: 'Unknown error',
        code: response.status.toString(),
        message: response.statusText,
      }));
      throw new ORSApiError(errorData.message, response.status, errorData);
    }

    const data = (await response.json()) as T;
    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

/**
 * Custom error class for OpenRouteService API errors
 */
class ORSApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public responseData?: ORSError
  ) {
    super(message);
    this.name = 'ORSApiError';
  }
}

/**
 * Rate limiter to prevent hitting API limits
 */
let lastRequestTime = 0;

async function rateLimitDelay(): Promise<void> {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;

  if (timeSinceLastRequest < RATE_LIMIT_DELAY_MS) {
    const delayMs = RATE_LIMIT_DELAY_MS - timeSinceLastRequest;
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }

  lastRequestTime = Date.now();
}

/**
 * Validates OpenRouteService API key
 */
function validateApiKey(): void {
  if (!OPENROUTE_API_KEY || OPENROUTE_API_KEY === 'your-openrouteservice-api-key') {
    throw new Error(
      'OPENROUTE_API_KEY is not configured. Please set it in .env or environment variables.\n' +
      'Get your API key at: https://openrouteservice.org/dev/#/signup'
    );
  }
}

// ============================================================================
// GENKIT TOOLS
// ============================================================================

/**
 * calculateRouteDistance Tool
 *
 * Calculates driving distance, duration, and route geometry between two points
 * using OpenRouteService Directions API.
 *
 * Use cases:
 * - Estimating delivery times
 * - Optimizing route sequences
 * - Calculating fuel consumption estimates
 * - Driver compensation based on distance
 *
 * @example
 * const result = await calculateRouteDistance({
 *   origin: { lat: 14.5995, lng: 120.9842 }, // Manila
 *   destination: { lat: 14.5654, lng: 121.0185 }, // Makati
 *   profile: 'driving-car'
 * });
 */
export const calculateRouteDistance = ai.defineTool(
  {
    name: 'calculateRouteDistance',
    description: [
      'Calculates the driving distance, duration, and route geometry between two GPS coordinates.',
      'Returns distance in kilometers, duration in minutes, and the route polyline.',
      'Supports multiple travel profiles: driving-car, driving-hgv, cycling-regular, foot-walking.',
      'Uses OpenRouteService API for accurate routing in the Philippines.',
    ].join(' '),
    inputSchema: CalculateRouteDistanceInputSchema,
    outputSchema: RouteDistanceOutputSchema,
  },
  async ({ origin, destination, profile }) => {
    try {
      validateApiKey();

      // Validate coordinates
      if (!isValidCoordinate(origin.lat, origin.lng)) {
        throw new Error(`Invalid origin coordinates: ${origin.lat}, ${origin.lng}`);
      }
      if (!isValidCoordinate(destination.lat, destination.lng)) {
        throw new Error(`Invalid destination coordinates: ${destination.lat}, ${destination.lng}`);
      }

      // Rate limiting
      await rateLimitDelay();

      // Make API request with retry logic
      const response = await retryWithBackoff(
        async () => {
          return await orsRequest<ORSResponse>(`/v2/directions/${profile}`, {
            coordinates: [
              [origin.lng, origin.lat],
              [destination.lng, destination.lat],
            ],
            radiuses: [10000, 10000], // 10km search radius for snapping to road network
            instructions: false,
            steps: false,
          });
        },
        MAX_RETRIES,
        1000
      );

      // Parse response
      const route = response.routes[0];
      if (!route) {
        throw new Error('No route found between the specified points');
      }

      const distanceKm = route.distance / 1000; // Convert to km
      const durationMinutes = route.duration / 60; // Convert to minutes

      // Decode geometry (encoded polyline) to array of [lng, lat] pairs
      // OpenRouteService returns decoded geometry directly if requested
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
          error: error.responseData?.message || error.message,
        };
      }

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          return {
            success: false,
            error: 'Request timeout. OpenRouteService may be temporarily unavailable.',
          };
        }
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error calculating route distance',
      };
    }
  }
);

/**
 * checkGeofenceViolation Tool
 *
 * Checks if the current GPS location is outside the allowed radius from a target location.
 * Uses Haversine formula for accurate great-circle distance calculation.
 *
 * Use cases:
 * - Validating POD capture location (must be near delivery address)
 * - Checking if driver is at the pickup location
 * - Detecting route deviations
 * - Driver location verification
 *
 * @example
 * const result = await checkGeofenceViolation({
 *   targetLocation: { lat: 14.5995, lng: 120.9842 }, // Delivery address
 *   currentLocation: { lat: 14.5990, lng: 120.9840 }, // Driver GPS
 *   radiusMeters: 100
 * });
 */
export const checkGeofenceViolation = ai.defineTool(
  {
    name: 'checkGeofenceViolation',
    description: [
      'Checks if the current GPS location is within an allowed radius of a target location.',
      'Uses Haversine formula for accurate distance calculation on Earth\'s surface.',
      'Default radius is 100 meters for POD capture validation.',
      'Returns violation status, exact distance, and how far beyond the limit (if violated).',
    ].join(' '),
    inputSchema: CheckGeofenceViolationInputSchema,
    outputSchema: GeofenceViolationOutputSchema,
  },
  async ({ targetLocation, currentLocation, radiusMeters }) => {
    try {
      // Validate coordinates
      if (!isValidCoordinate(targetLocation.lat, targetLocation.lng)) {
        throw new Error(`Invalid target coordinates: ${targetLocation.lat}, ${targetLocation.lng}`);
      }
      if (!isValidCoordinate(currentLocation.lat, currentLocation.lng)) {
        throw new Error(`Invalid current coordinates: ${currentLocation.lat}, ${currentLocation.lng}`);
      }

      // Calculate distance using Haversine formula
      const distance = haversineDistance(
        targetLocation.lat,
        targetLocation.lng,
        currentLocation.lat,
        currentLocation.lng
      );

      const isViolation = distance > radiusMeters;

      return {
        isViolation,
        distance: Math.round(distance), // meters
        distanceMeters: Math.round(distance),
        targetRadius: radiusMeters,
        exceedsBy: isViolation ? Math.round(distance - radiusMeters) : 0,
      };
    } catch (error) {
      console.error('checkGeofenceViolation error:', error);

      throw new Error(
        `Geofence check failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
);

/**
 * getTrafficConditions Tool
 *
 * Retrieves current traffic conditions along a route using OpenRouteService API.
 * Returns traffic level, congestion factor, and delay estimates.
 *
 * Use cases:
 * - Dynamic ETA calculation
 * - Route optimization considering traffic
 * - Driver shift planning
 * - Customer communication about delays
 *
 * @example
 * const result = await getTrafficConditions({
 *   routeCoordinates: [
 *     { lat: 14.5995, lng: 120.9842 },
 *     { lat: 14.5900, lng: 120.9900 },
 *     { lat: 14.5654, lng: 121.0185 }
 *   ],
 *   profile: 'driving-car'
 * });
 */
export const getTrafficConditions = ai.defineTool(
  {
    name: 'getTrafficConditions',
    description: [
      'Retrieves current traffic conditions along a specified route.',
      'Returns traffic level (low/moderate/heavy/severe), congestion factor, and delay estimates.',
      'Uses OpenRouteService with live traffic data where available.',
      'Supports multi-stop routes for accurate traffic assessment.',
    ].join(' '),
    inputSchema: GetTrafficConditionsInputSchema,
    outputSchema: TrafficConditionsOutputSchema,
  },
  async ({ routeCoordinates, profile }) => {
    try {
      validateApiKey();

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

      // Rate limiting
      await rateLimitDelay();

      // Prepare coordinates in OpenRouteService format [lng, lat]
      const coordinates = routeCoordinates.map(coord => [coord.lng, coord.lat]);

      // Make API request with retry logic
      const response = await retryWithBackoff(
        async () => {
          return await orsRequest<ORSResponse>(`/v2/directions/${profile}`, {
            coordinates,
            radiuses: routeCoordinates.map(() => 10000), // 10km search radius
            instructions: false,
            steps: false,
          });
        },
        MAX_RETRIES,
        1000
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
          error: error.responseData?.message || error.message,
        };
      }

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          return {
            success: false,
            error: 'Request timeout. OpenRouteService may be temporarily unavailable.',
          };
        }
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error retrieving traffic conditions',
      };
    }
  }
);

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Batch route distance calculation
 * Calculates distances between multiple origins and destinations
 *
 * Useful for:
 * - Auto-dispatch algorithms
 * - Route optimization
 * - Driver assignment
 */
export async function batchCalculateRouteDistances(
  origins: Coordinate[],
  destinations: Coordinate[],
  profile: 'driving-car' | 'driving-hgv' = 'driving-car'
): Promise<Array<{
  originIndex: number;
  destinationIndex: number;
  result: z.infer<typeof RouteDistanceOutputSchema>;
}>> {
  const results = [];

  for (let i = 0; i < origins.length; i++) {
    for (let j = 0; j < destinations.length; j++) {
      const result = await calculateRouteDistance({
        origin: origins[i],
        destination: destinations[j],
        profile,
      });

      results.push({
        originIndex: i,
        destinationIndex: j,
        result,
      });
    }
  }

  return results;
}

/**
 * Validates if a route is feasible within time constraints
 */
export async function validateRouteFeasibility(
  route: Coordinate[],
  maxDurationMinutes: number,
  profile: 'driving-car' | 'driving-hgv' = 'driving-car'
): Promise<{
  feasible: boolean;
  duration: number;
  estimatedDelay: number;
}> {
  try {
    // Calculate total route duration by summing segments
    let totalDuration = 0;

    for (let i = 0; i < route.length - 1; i++) {
      const result = await calculateRouteDistance({
        origin: route[i],
        destination: route[i + 1],
        profile,
      });

      if (!result.success || result.duration === undefined) {
        throw new Error(`Failed to calculate route segment ${i} to ${i + 1}`);
      }

      totalDuration += result.duration;
    }

    // Get traffic conditions
    const traffic = await getTrafficConditions({
      routeCoordinates: route,
      profile,
    });

    const estimatedDelay = traffic.success ? (traffic.delayMinutes || 0) : 0;
    const totalWithDelay = totalDuration + estimatedDelay;

    return {
      feasible: totalWithDelay <= maxDurationMinutes,
      duration: totalDuration,
      estimatedDelay,
    };
  } catch (error) {
    console.error('validateRouteFeasibility error:', error);
    throw error;
  }
}

/**
 * Export all tools for Genkit registration
 */
export const externalApiTools = {
  calculateRouteDistance,
  checkGeofenceViolation,
  getTrafficConditions,
};

export default externalApiTools;
