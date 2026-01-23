/**
 * NEXUS Fleet Management Platform
 *
 * Driver Tools for Genkit AI Workflows
 *
 * This module contains tools for retrieving driver data and GPS telemetry.
 * These tools enable AI workflows to query drivers for:
 * - Auto-dispatch decision making
 * - Real-time tracking and route optimization
 * - Fraud detection analysis
 * - Driver performance monitoring
 *
 * @module ai/tools/driverTools
 */

import { z } from 'zod';

import { ai } from '../genkit.config';
import type {
  GenkitToolContext,
  DriverStatus,
  DriverLocation,
  DriverPerformanceMetrics,
  Coordinates,
} from '../types/shared';

// Re-export types for backward compatibility
export type { DriverStatus, DriverLocation, DriverPerformanceMetrics } from '../types/shared';

/**
 * GPS Coordinates alias for backward compatibility
 * @deprecated Use Coordinates from shared types instead
 */
export interface GPSCoordinates extends Coordinates {}

/**
 * Driver data structure
 */
export interface DriverData {
  _id: string;
  companyId: string;
  userId: string;
  name: string;
  phone: string;
  licenseNumber: string;
  licenseExpiry: number;
  status: DriverStatus;
  assignedVehicleId?: string;
  currentLocation?: DriverLocation;
  performanceMetrics: DriverPerformanceMetrics;
}

/**
 * Tool: Get Active Drivers
 *
 * Retrieves all active drivers with real-time GPS locations and performance metrics.
 * Used by auto-dispatch workflows to match shipments with available drivers.
 *
 * Returns drivers with status 'active' or 'on_route' including GPS location,
 * assigned vehicle ID, and performance metrics (completion rate, avg delivery time, fraud incidents).
 *
 * @example
 * ```typescript
 * const drivers = await getActiveDrivers({ companyId: 'comp_abc123' });
 * // Returns: [{ _id, name, phone, status, currentLocation, assignedVehicleId, performanceMetrics }, ...]
 * ```
 */
export const getActiveDrivers = ai.defineTool(
  {
    name: 'getActiveDrivers',
    description:
      'Retrieves active drivers with real-time GPS locations and performance metrics. ' +
      'Returns drivers with status "active" or "on_route". Empty array if no active drivers exist.',

    inputSchema: z.object({
      companyId: z.string().min(1).describe('Convex company ID to scope the query'),
    }),

    outputSchema: z.array(
      z.object({
        _id: z.string(),
        name: z.string(),
        phone: z.string(),
        licenseNumber: z.string(),
        licenseExpiry: z.number(),
        status: z.string(),
        currentLocation: z
          .object({
            lat: z.number(),
            lng: z.number(),
            timestamp: z.number(),
            accuracy: z.number(),
          })
          .optional(),
        assignedVehicleId: z.string().optional(),
        performanceMetrics: z.object({
          completionRate: z.number(),
          avgDeliveryTime: z.number(),
          fraudIncidents: z.number(),
        }),
      })
    ),
  },
  async ({ companyId }, context: GenkitToolContext) => {
    try {
      // Query all drivers for the company (filtered by status)
      const allDrivers = await context.runQuery<DriverData[]>('drivers:listByStatus', {
        companyId,
        status: 'active',
      });

      // Also get drivers on route
      const driversOnRoute = await context.runQuery<DriverData[]>('drivers:listByStatus', {
        companyId,
        status: 'on_route',
      });

      // Combine both sets
      const activeDrivers = [...allDrivers, ...driversOnRoute];

      // For each driver, fetch their latest GPS log
      const driversWithLocation = await Promise.all(
        activeDrivers.map(async (driver: { _id: string }) => {
          const latestGPS = await context.runQuery('gps_logs:getLatest', {
            driverId: driver._id,
          });

          // Update currentLocation from latest GPS log
          if (latestGPS) {
            return {
              ...driver,
              currentLocation: {
                lat: latestGPS.coordinates.lat,
                lng: latestGPS.coordinates.lng,
                timestamp: latestGPS.timestamp,
                accuracy: latestGPS.accuracy,
              },
            };
          }

          return driver;
        })
      );

      return driversWithLocation;
    } catch (error) {
      throw new Error(
        `getActiveDrivers: Failed to retrieve active drivers for company ${companyId} - ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
);

/**
 * Tool: Get Driver Location
 *
 * Retrieves the most recent GPS coordinates for a specific driver.
 * Used for real-time tracking and route optimization.
 *
 * Returns the single most recent GPS log entry with coordinates, accuracy,
 * timestamp, speed, heading, and fraud detection flags (mock location, VPN).
 *
 * @example
 * ```typescript
 * const location = await getDriverLocation({ driverId: 'driver_456' });
 * // Returns: { lat, lng, timestamp, accuracy, speed?, heading?, isMockLocation, isVPNDetected }
 * ```
 */
export const getDriverLocation = ai.defineTool(
  {
    name: 'getDriverLocation',
    description:
      'Retrieves the most recent GPS coordinates for a specific driver. ' +
      'Returns the single most recent GPS log entry with telemetry data. ' +
      'Null if no GPS logs exist for the driver.',

    inputSchema: z.object({
      driverId: z.string().min(1).describe('Convex driver ID to fetch location for'),
    }),

    outputSchema: z.object({
      lat: z.number(),
      lng: z.number(),
      timestamp: z.number(),
      accuracy: z.number(),
      speed: z.number().optional(),
      heading: z.number().optional(),
      isMockLocation: z.boolean(),
      isVPNDetected: z.boolean(),
    }).nullable(),
  },
  async ({ driverId }, context: GenkitToolContext) => {
    try {
      // Query the most recent GPS log for the driver
      const latestGPS = await context.runQuery<{ coordinates: { lat: number; lng: number }; timestamp: number; accuracy: number; speed?: number; heading?: number; isMockLocation: boolean; isVPNDetected: boolean } | null>('gps_logs:getLatest', {
        driverId,
      });

      if (!latestGPS) {
        return null;
      }

      return {
        lat: latestGPS.coordinates.lat,
        lng: latestGPS.coordinates.lng,
        timestamp: latestGPS.timestamp,
        accuracy: latestGPS.accuracy,
        speed: latestGPS.speed,
        heading: latestGPS.heading,
        isMockLocation: latestGPS.isMockLocation,
        isVPNDetected: latestGPS.isVPNDetected,
      };
    } catch (error) {
      throw new Error(
        `getDriverLocation: Failed to retrieve location for driver ${driverId} - ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
);

/**
 * Tool: Get Driver by ID
 *
 * Retrieves a specific driver's profile including performance metrics,
 * assigned vehicle, and current status.
 *
 * Returns complete driver profile with performance metrics
 * (completion rate, avg delivery time, fraud incidents) and license info.
 *
 * @example
 * ```typescript
 * const driver = await getDriverById({ driverId: 'driver_456' });
 * // Returns: { _id, name, phone, status, assignedVehicleId, performanceMetrics, ... }
 * ```
 */
export const getDriverById = ai.defineTool(
  {
    name: 'getDriverById',
    description:
      'Retrieves a specific driver\'s complete profile by ID. ' +
      'Includes driver profile, status, assigned vehicle ID, and performance metrics. ' +
      'Null if driver not found.',

    inputSchema: z.object({
      driverId: z.string().describe('Convex driver ID to retrieve'),
    }),

    outputSchema: z.object({
      _id: z.string(),
      companyId: z.string(),
      userId: z.string(),
      name: z.string(),
      phone: z.string(),
      licenseNumber: z.string(),
      licenseExpiry: z.number(),
      status: z.string(),
      assignedVehicleId: z.string().optional(),
      performanceMetrics: z.object({
        completionRate: z.number(),
        avgDeliveryTime: z.number(),
        fraudIncidents: z.number(),
      }),
    }).nullable(),
  },
  async ({ driverId }, context: GenkitToolContext) => {
    try {
      // Query the driver by ID
      const driver = await context.runQuery<DriverData | null>('drivers:get', {
        id: driverId,
      });

      return driver;
    } catch (error) {
      throw new Error(
        `getDriverById: Failed to retrieve driver ${driverId} - ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
);

/**
 * Tool: Get Driver by ID (with latest GPS location)
 *
 * Retrieves a driver's profile with their most recent GPS location.
 * Combines driver profile data with latest GPS telemetry.
 *
 * Returns driver profile with current location including GPS accuracy,
 * timestamp, and fraud detection flags (mock location, VPN).
 */
export const getDriverByIdWithLocation = ai.defineTool(
  {
    name: 'getDriverByIdWithLocation',
    description:
      'Retrieves a driver\'s profile with their most recent GPS location. ' +
      'Combines driver profile data with the latest GPS telemetry. ' +
      'Null if driver not found or no GPS data available.',

    inputSchema: z.object({
      driverId: z.string().describe('Convex driver ID to retrieve'),
    }),

    outputSchema: z.object({
      _id: z.string(),
      name: z.string(),
      phone: z.string(),
      status: z.string(),
      assignedVehicleId: z.string().optional(),
      performanceMetrics: z.object({
        completionRate: z.number(),
        avgDeliveryTime: z.number(),
        fraudIncidents: z.number(),
      }),
      currentLocation: z
        .object({
          lat: z.number(),
          lng: z.number(),
          timestamp: z.number(),
          accuracy: z.number(),
          speed: z.number().optional(),
          heading: z.number().optional(),
          isMockLocation: z.boolean(),
          isVPNDetected: z.boolean(),
        })
        .optional(),
    }).nullable(),
  },
  async ({ driverId }, context: GenkitToolContext) => {
    try {
      // Query the driver by ID
      const driver = await context.runQuery<DriverData | null>('drivers:get', {
        id: driverId,
      });

      if (!driver) {
        return null;
      }

      // Get latest GPS location
      const latestGPS = await context.runQuery<{ coordinates: { lat: number; lng: number }; timestamp: number; accuracy: number; speed?: number; heading?: number; isMockLocation: boolean; isVPNDetected: boolean } | null>('gps_logs:getLatest', {
        driverId,
      });

      return {
        ...driver,
        currentLocation: latestGPS
          ? {
              lat: latestGPS.coordinates.lat,
              lng: latestGPS.coordinates.lng,
              timestamp: latestGPS.timestamp,
              accuracy: latestGPS.accuracy,
              speed: latestGPS.speed,
              heading: latestGPS.heading,
              isMockLocation: latestGPS.isMockLocation,
              isVPNDetected: latestGPS.isVPNDetected,
            }
          : undefined,
      };
    } catch (error) {
      throw new Error(
        `getDriverByIdWithLocation: Failed to retrieve driver ${driverId} with location - ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
);

/**
 * Tool: Get GPS Logs for Driver
 *
 * Retrieves GPS logs for a driver within a time range.
 * Used for route history analysis and fraud detection.
 *
 * Returns GPS telemetry with location, accuracy, speed, heading,
 * and fraud detection flags for route replay and verification.
 */
export const getGPSLogsForDriver = ai.defineTool(
  {
    name: 'getGPSLogsForDriver',
    description:
      'Retrieves GPS logs for a driver within a time range. ' +
      'Used for route history analysis and fraud detection. ' +
      'Returns GPS telemetry with location, accuracy, speed, and heading.',

    inputSchema: z.object({
      driverId: z.string().describe('Convex driver ID'),
      startTime: z.number().describe('Start timestamp (Unix milliseconds)'),
      endTime: z.number().describe('End timestamp (Unix milliseconds)'),
    }),

    outputSchema: z.array(
      z.object({
        _id: z.string(),
        driverId: z.string(),
        timestamp: z.number(),
        coordinates: z.object({ lat: z.number(), lng: z.number() }),
        accuracy: z.number(),
        speed: z.number().optional(),
        heading: z.number().optional(),
        isMockLocation: z.boolean(),
        isVPNDetected: z.boolean(),
        batteryLevel: z.number().optional(),
      })
    ),
  },
  async ({ driverId, startTime, endTime }, context: GenkitToolContext) => {
    try {
      // Query GPS logs for driver in time range
      const logs = await context.runQuery<Array<{ _id: string; driverId: string; timestamp: number; coordinates: { lat: number; lng: number }; accuracy: number; speed?: number; heading?: number; isMockLocation: boolean; isVPNDetected: boolean; batteryLevel?: number }>>('gps_logs:getByTimeRange', {
        driverId,
        startTime,
        endTime,
      });

      return logs;
    } catch (error) {
      throw new Error(
        `getGPSLogsForDriver: Failed to retrieve GPS logs for driver ${driverId} - ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
);

/**
 * Export all driver tools for easy importing
 */
export const driverTools = {
  getActiveDrivers,
  getDriverLocation,
  getDriverById,
  getDriverByIdWithLocation,
  getGPSLogsForDriver,
};

/**
 * Driver tool metadata for documentation and registration
 */
export const driverToolMetadata = {
  getActiveDrivers: { category: 'drivers', description: 'Retrieve active drivers with GPS locations and performance metrics', requiresAuth: true, requiredRole: ['manager', 'admin'] },
  getDriverLocation: { category: 'location', description: 'Retrieve latest GPS coordinates for a specific driver', requiresAuth: true, requiredRole: ['driver', 'manager', 'admin'] },
  getDriverById: { category: 'drivers', description: 'Retrieve complete driver profile by ID', requiresAuth: true, requiredRole: ['driver', 'manager', 'admin'] },
  getDriverByIdWithLocation: { category: 'drivers', description: 'Retrieve driver profile with latest GPS location', requiresAuth: true, requiredRole: ['driver', 'manager', 'admin'] },
  getGPSLogsForDriver: { category: 'gps', description: 'Retrieve GPS logs for a driver within a time range', requiresAuth: true, requiredRole: ['driver', 'manager', 'admin'] },
};
