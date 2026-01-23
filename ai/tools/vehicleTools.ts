/**
 * NEXUS Fleet Management Platform
 *
 * Vehicle Tools for Genkit AI Workflows
 *
 * This module contains tools for retrieving vehicle data.
 * These tools enable AI workflows to query vehicles for:
 * - Route optimization and load planning
 * - Capacity checking in dispatch optimization
 * - Maintenance scheduling
 *
 * @module ai/tools/vehicleTools
 */

import { z } from 'zod';

import { ai } from '../genkit.config';
import type {
  GenkitToolContext,
  VehicleType,
  VehicleStatus,
  VehicleCapacity,
} from '../types/shared';

// Re-export types for backward compatibility
export type { VehicleType, VehicleStatus, VehicleCapacity } from '../types/shared';

/**
 * Vehicle data structure
 */
export interface VehicleData {
  _id: string;
  companyId: string;
  plateNumber: string;
  type: VehicleType;
  capacity: VehicleCapacity;
  status: VehicleStatus;
  mileage: number;
  lastServiceDate?: number;
  nextServiceDue?: number;
  assignedDriverId?: string;
}

/**
 * Tool: Get Vehicle by ID
 *
 * Retrieves vehicle information including capacity, status, and maintenance data.
 * Used for route optimization and load planning.
 *
 * Features:
 * - Returns vehicle capacity (weight, volume, parcels)
 * - Includes vehicle status and mileage
 * - Includes maintenance dates
 * - Used for capacity checking in dispatch optimization
 *
 * Input Validation:
 * - vehicleId: Must be a valid Convex vehicle ID
 *
 * Output:
 * - Complete vehicle object or null if not found
 *
 * @example
 * ```typescript
 * const vehicle = await getVehicleById({
 *   vehicleId: 'veh_789'
 * });
 *
 * // Returns:
 * // {
 * //   _id: 'veh_789',
 * //   companyId: 'comp_abc123',
 * //   plateNumber: 'ABC 1234',
 * //   type: 'truck',
 * //   capacity: {
 * //     weight: 1000,
 * //     volume: 5.5,
 * //     parcels: 50
 * //   },
 * //   status: 'available',
 * //   mileage: 45000,
 * //   lastServiceDate: 1704067200000,
 * //   nextServiceDue: 1706659200000
 * // }
 * ```
 */
export const getVehicleById = ai.defineTool(
  {
    name: 'getVehicleById',
    description: `Retrieves vehicle information by ID.

    This tool is used for route optimization and load planning.
    Returns vehicle capacity, status, and maintenance data.

    Key data included:
    - Vehicle type and plate number
    - Capacity (weight, volume, parcels)
    - Current status and mileage
    - Maintenance dates (last service, next due)

    Returns null if vehicle not found.`,

    inputSchema: z.object({
      vehicleId: z.string().describe('Convex vehicle ID to retrieve'),
    }),

    outputSchema: z.object({
      _id: z.string(),
      companyId: z.string(),
      plateNumber: z.string(),
      type: z.string(),
      capacity: z.object({
        weight: z.number(),
        volume: z.number(),
        parcels: z.number(),
      }),
      status: z.string(),
      mileage: z.number(),
      lastServiceDate: z.number(),
      nextServiceDue: z.number(),
    }).nullable(),
  },
  async ({ vehicleId }, context: GenkitToolContext) => {
    // Query the vehicle by ID
    const vehicle = await context.runQuery<VehicleData | null>('vehicles:get', {
      id: vehicleId,
    });

    return vehicle;
  }
);

/**
 * Export all vehicle tools for easy importing
 */
export const vehicleTools = {
  getVehicleById,
};

/**
 * Vehicle tool metadata for documentation and registration
 */
export const vehicleToolMetadata = {
  getVehicleById: {
    category: 'vehicles',
    description: 'Retrieve vehicle information including capacity and maintenance data',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },
};
