/**
 * NEXUS Fleet Management Platform
 *
 * Shipment Tools for Genkit AI Workflows
 *
 * This module contains tools for retrieving and managing shipment data.
 * These tools enable AI workflows to query shipments for:
 * - Auto-dispatch decision making
 * - Shipment status tracking
 * - Batch shipment operations
 *
 * @module ai/tools/shipmentTools
 */

import { z } from 'zod';

import { ai } from '../genkit.config';
import { PRIORITY_ORDER } from './constants';
import type {
  GenkitToolContext,
  Coordinates,
  TimeWindow,
  PackageDetails,
  ShipmentPriority,
  ShipmentStatus,
  AIMetadata,
} from '../types/shared';

// Re-export types for backward compatibility
export type { ShipmentPriority, ShipmentStatus } from '../types/shared';

/**
 * Shipment data structure
 */
export interface ShipmentData {
  _id: string;
  companyId: string;
  priority: ShipmentPriority;
  status?: ShipmentStatus;
  driverId?: string;
  pickup: {
    address: string;
    coordinates: Coordinates;
    timeWindow: TimeWindow;
  };
  delivery: {
    address: string;
    coordinates: Coordinates;
    timeWindow: TimeWindow;
    instructions?: string;
  };
  package: PackageDetails;
  podId?: string;
  podSignature?: string;
  podTimestamp?: number;
  podLocation?: Coordinates;
  aiMetadata?: AIMetadata;
  createdAt: number;
  updatedAt: number;
}

/**
 * Tool: Get Unassigned Shipments
 *
 * Retrieves all pending shipments that await driver assignment.
 * Used by auto-dispatch workflows to identify shipments requiring allocation.
 *
 * Features:
 * - Filters by company ID for multi-tenant isolation
 * - Returns only shipments with 'pending' status (no driver assigned)
 * - Includes coordinates, time windows, package details for optimization
 * - Sorted by priority (urgent, high, medium, low) then creation time
 *
 * Input Validation:
 * - companyId: Must be a valid Convex company ID string
 *
 * Output:
 * - Array of shipment objects with full pickup/delivery details
 * - Empty array if no pending shipments exist
 *
 * @example
 * ```typescript
 * const shipments = await getUnassignedShipments({
 *   companyId: 'comp_abc123'
 * });
 *
 * // Returns:
 * // [
 * //   {
 * //     _id: 'ship_789',
 * //     priority: 'urgent',
 * //     pickup: { address: '...', coordinates: {...}, timeWindow: {...} },
 * //     delivery: { address: '...', coordinates: {...}, timeWindow: {...} },
 * //     package: { weight: 5.2, dimensions: {...}, description: '...' },
 * //     createdAt: 1704123456789
 * //   },
 * //   ...
 * // ]
 * ```
 */
export const getUnassignedShipments = ai.defineTool(
  {
    name: 'getUnassignedShipments',
    description: `Retrieves all pending (unassigned) shipments for a company that await driver assignment.

    This tool is used by AI auto-dispatch workflows to identify shipments requiring allocation.
    Returns shipments sorted by priority (urgent > high > medium > low) then creation time.

    Key data included:
    - Pickup/delivery addresses with GPS coordinates
    - Time windows for pickup and delivery
    - Package details (weight, dimensions, description)
    - Priority level for optimization
    - Creation timestamp for FIFO ordering

    Returns empty array if no pending shipments exist.`,

    inputSchema: z.object({
      companyId: z.string().min(1).describe('Convex company ID to scope the query'),
    }),

    outputSchema: z.array(
      z.object({
        _id: z.string(),
        priority: z.string(),
        pickup: z.object({
          address: z.string(),
          coordinates: z.object({ lat: z.number(), lng: z.number() }),
          timeWindow: z.object({ start: z.number(), end: z.number() }),
        }),
        delivery: z.object({
          address: z.string(),
          coordinates: z.object({ lat: z.number(), lng: z.number() }),
          timeWindow: z.object({ start: z.number(), end: z.number() }),
          instructions: z.string().optional(),
        }),
        package: z.object({
          weight: z.number(),
          dimensions: z.object({ l: z.number(), w: z.number(), h: z.number() }).optional(),
          description: z.string(),
        }),
        createdAt: z.number(),
        updatedAt: z.number(),
      })
    ),
  },
  async ({ companyId }, context: GenkitToolContext) => {
    try {
      // Query Convex for pending shipments
      const pendingShipments = await context.runQuery<ShipmentData[]>('shipments:queries:listPending', {});

      // Filter by company ID (multi-tenant scoping)
      const companyShipments = pendingShipments.filter(
        (shipment: { companyId: string }) => shipment.companyId === companyId
      );

      // Sort by priority (urgent > high > medium > low) then creation time
      const sortedShipments = companyShipments.sort(
        (a: { priority: ShipmentPriority; createdAt: number }, b: { priority: ShipmentPriority; createdAt: number }) => {
          const priorityDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
          if (priorityDiff !== 0) {
            return priorityDiff;
          }
          return b.createdAt - a.createdAt; // Newest first for same priority
        }
      );

      return sortedShipments;
    } catch (error) {
      throw new Error(
        `getUnassignedShipments: Failed to retrieve pending shipments - ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
);

/**
 * Tool: Get Shipment by ID
 *
 * Retrieves complete shipment details including pickup/delivery addresses,
 * POD status, and AI metadata.
 *
 * Features:
 * - Returns full shipment object with all fields
 * - Includes POD data if delivered
 * - Includes AI metadata (dispatch recommendations, confidence scores)
 * - Includes time windows and package details
 *
 * Input Validation:
 * - shipmentId: Must be a valid Convex shipment ID
 *
 * Output:
 * - Complete shipment object or null if not found
 *
 * @example
 * ```typescript
 * const shipment = await getShipmentById({
 *   shipmentId: 'ship_789'
 * });
 *
 * // Returns:
 * // {
 * //   _id: 'ship_789',
 * //   status: 'in_transit',
 * //   priority: 'high',
 * //   driverId: 'driver_456',
 * //   pickup: { ... },
 * //   delivery: { ... },
 * //   package: { ... },
 * //   podId: null,
 * //   podSignature: null,
 * //   podTimestamp: null,
 * //   aiMetadata: {
 * //     assignedByAI: true,
 * //     confidenceScore: 0.92,
 * //     reasoning: 'Driver is closest to pickup location...',
 * //     modelUsed: 'gemini-2.0-flash'
 * //   },
 * //   createdAt: 1704123456789,
 * //   updatedAt: 1704123500000
 * // }
 * ```
 */
export const getShipmentById = ai.defineTool(
  {
    name: 'getShipmentById',
    description: `Retrieves complete shipment details by ID.

    This tool is used to fetch full shipment information including:
    - Pickup and delivery addresses with coordinates
    - Time windows for pickup and delivery
    - Package details (weight, dimensions, description)
    - Assigned driver (if any)
    - POD data (photo, signature, timestamp) if delivered
    - AI metadata (dispatch recommendations, confidence scores)

    Returns null if shipment not found.`,

    inputSchema: z.object({
      shipmentId: z.string().describe('Convex shipment ID to retrieve'),
    }),

    outputSchema: z.object({
      _id: z.string(),
      status: z.string(),
      priority: z.string(),
      driverId: z.string().optional(),
      pickup: z.object({
        address: z.string(),
        coordinates: z.object({ lat: z.number(), lng: z.number() }),
        timeWindow: z.object({ start: z.number(), end: z.number() }),
      }),
      delivery: z.object({
        address: z.string(),
        coordinates: z.object({ lat: z.number(), lng: z.number() }),
        timeWindow: z.object({ start: z.number(), end: z.number() }),
        instructions: z.string().optional(),
      }),
      package: z.object({
        weight: z.number(),
        dimensions: z.object({ l: z.number(), w: z.number(), h: z.number() }).optional(),
        description: z.string(),
      }),
      podId: z.string().optional(),
      podSignature: z.string().optional(),
      podTimestamp: z.number().optional(),
      podLocation: z.object({ lat: z.number(), lng: z.number() }).optional(),
      aiMetadata: z.object({
        assignedByAI: z.boolean(),
        confidenceScore: z.number(),
        reasoning: z.string(),
        modelUsed: z.string(),
      }).optional(),
      createdAt: z.number(),
      updatedAt: z.number(),
    }).nullable(),
  },
  async ({ shipmentId }, context: GenkitToolContext) => {
    try {
      // Query the shipment by ID
      const shipment = await context.runQuery<ShipmentData | null>('shipments:queries:getById', {
        id: shipmentId,
      });

      return shipment;
    } catch (error) {
      throw new Error(
        `getShipmentById: Failed to retrieve shipment ${shipmentId} - ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
);

/**
 * Tool: Get Company Shipments
 *
 * Retrieves all shipments for a company, optionally filtered by status.
 * Used for comprehensive shipment analysis and batch operations.
 *
 * Features:
 * - Filters by company ID for multi-tenant isolation
 * - Optional status filter (pending, assigned, in_transit, delivered, etc.)
 * - Returns all shipment fields including POD and AI metadata
 * - Sorted by creation date (newest first)
 *
 * Input Validation:
 * - companyId: Must be a valid Convex company ID
 * - status: Optional status filter
 *
 * Output:
 * - Array of shipment objects
 * - Empty array if no shipments match criteria
 */
export const getCompanyShipments = ai.defineTool(
  {
    name: 'getCompanyShipments',
    description: `Retrieves all shipments for a company, optionally filtered by status.

    This tool is used for comprehensive shipment analysis and batch operations.
    Returns all shipments for the company with optional status filtering.

    Key data included:
    - Pickup/delivery addresses with coordinates
    - Time windows for pickup and delivery
    - Package details (weight, dimensions, description)
    - Assigned driver (if any)
    - POD data (photo, signature, timestamp) if delivered
    - AI metadata (dispatch recommendations, confidence scores)

    Returns empty array if no shipments match criteria.`,

    inputSchema: z.object({
      companyId: z.string().describe('Convex company ID to scope the query'),
      status: z
        .string()
        .optional()
        .describe('Optional status filter (pending, assigned, in_transit, delivered, etc.)'),
    }),

    outputSchema: z.array(
      z.object({
        _id: z.string(),
        status: z.string(),
        priority: z.string(),
        driverId: z.string().optional(),
        pickup: z.object({
          address: z.string(),
          coordinates: z.object({ lat: z.number(), lng: z.number() }),
          timeWindow: z.object({ start: z.number(), end: z.number() }),
        }),
        delivery: z.object({
          address: z.string(),
          coordinates: z.object({ lat: z.number(), lng: z.number() }),
          timeWindow: z.object({ start: z.number(), end: z.number() }),
          instructions: z.string().optional(),
        }),
        package: z.object({
          weight: z.number(),
          dimensions: z.object({ l: z.number(), w: z.number(), h: z.number() }).optional(),
          description: z.string(),
        }),
        podId: z.string().optional(),
        podSignature: z.string().optional(),
        podTimestamp: z.number().optional(),
        podLocation: z.object({ lat: z.number(), lng: z.number() }).optional(),
        aiMetadata: z
          .object({
            assignedByAI: z.boolean(),
            confidenceScore: z.number(),
            reasoning: z.string(),
            modelUsed: z.string(),
          })
          .optional(),
        createdAt: z.number(),
        updatedAt: z.number(),
      })
    ),
  },
  async ({ companyId, status }, context: GenkitToolContext) => {
    try {
      // Query shipments by company
      const shipments = await context.runQuery<ShipmentData[]>('shipments:queries:listByCompany', {
        companyId,
      });

      // Filter by status if specified
      const filteredShipments = status
        ? shipments.filter((s: { status: string }) => s.status === status)
        : shipments;

      // Sort by creation date (newest first)
      return filteredShipments.sort(
        (a: { createdAt: number }, b: { createdAt: number }) => b.createdAt - a.createdAt
      );
    } catch (error) {
      throw new Error(
        `getCompanyShipments: Failed to retrieve shipments for company ${companyId} - ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
);

/**
 * Export all shipment tools for easy importing
 */
export const shipmentTools = {
  getUnassignedShipments,
  getShipmentById,
  getCompanyShipments,
};

/**
 * Shipment tool metadata for documentation and registration
 */
export const shipmentToolMetadata = {
  getUnassignedShipments: {
    category: 'shipments',
    description: 'Retrieve pending shipments awaiting driver assignment',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },
  getShipmentById: {
    category: 'shipments',
    description: 'Retrieve complete shipment details by ID',
    requiresAuth: true,
    requiredRole: ['driver', 'manager', 'admin'],
  },
  getCompanyShipments: {
    category: 'shipments',
    description: 'Retrieve all shipments for a company, optionally filtered by status',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },
};
