/**
 * NEXUS Fleet Management Platform
 *
 * Shared Type Definitions for AI Module
 *
 * This file contains common type definitions used across the AI module.
 * Includes Genkit tool context interfaces and data structures.
 *
 * @module ai/types/shared
 */

/**
 * Genkit Tool Context Interface
 * Provides methods to interact with Convex backend from within Genkit tools
 *
 * This interface is used by all tools to access Convex queries and mutations.
 * The context is automatically provided by Genkit when tools are called.
 *
 * @example
 * ```typescript
 * export const myTool = ai.defineTool(
 *   { ... },
 *   async ({ input }, context: GenkitToolContext) => {
 *     const data = await context.runQuery<DataType>('myQuery', { input });
 *     return data;
 *   }
 * );
 * ```
 */
export interface GenkitToolContext {
  /**
   * Execute a Convex query
   * @param queryName - Name of the query function (e.g., 'shipments:get')
   * @param args - Arguments to pass to the query
   * @returns Promise with query result
   */
  runQuery: <T = unknown>(queryName: string, args: Record<string, unknown>) => Promise<T>;

  /**
   * Execute a Convex mutation
   * @param mutationName - Name of the mutation function (e.g., 'shipments:create')
   * @param args - Arguments to pass to the mutation
   * @returns Promise with mutation result
   */
  runMutation: <T = unknown>(mutationName: string, args: Record<string, unknown>) => Promise<T>;
}

/**
 * Genkit Flow Context Interface
 * Provides methods to interact with Convex backend from within Genkit flows
 *
 * Flows have access to the same methods as tools, plus additional metadata.
 *
 * @example
 * ```typescript
 * export const myFlow = ai.defineFlow(
 *   { ... },
 *   async (input, flowContext: GenkitFlowContext) => {
 *     const data = await flowContext.runQuery<DataType>('myQuery', { input });
 *     return data;
 *   }
 * );
 * ```
 */
export interface GenkitFlowContext extends GenkitToolContext {
  /**
   * Trace ID for observability (from OpenTelemetry)
   */
  traceId?: string;

  /**
   * User ID who triggered the flow
   */
  userId?: string;

  /**
   * Additional metadata
   */
  metadata?: Record<string, unknown>;
}

/**
 * GPS Coordinates
 */
export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Time Window for pickup/delivery
 */
export interface TimeWindow {
  start: number; // Unix timestamp
  end: number;   // Unix timestamp
}

/**
 * Package Details
 */
export interface PackageDetails {
  weight: number;  // Weight in kg
  dimensions?: {
    l: number; // Length in cm
    w: number; // Width in cm
    h: number; // Height in cm
  };
  description: string;
}

/**
 * Driver Performance Metrics
 */
export interface DriverPerformanceMetrics {
  completionRate: number;    // 0-1, percentage of successful deliveries
  avgDeliveryTime: number;    // Average time in minutes
  fraudIncidents: number;     // Count of fraud incidents
}

/**
 * Driver Location Data
 */
export interface DriverLocation {
  lat: number;
  lng: number;
  timestamp: number;
  accuracy: number;
  speed?: number;
  heading?: number;
  isMockLocation: boolean;
  isVPNDetected: boolean;
}

/**
 * Vehicle Capacity Specification
 */
export interface VehicleCapacity {
  weight: number;  // Maximum weight in kg
  volume: number;  // Maximum volume in cubic meters
  parcels: number; // Maximum number of parcels
}

/**
 * Shipment Priority Levels
 */
export type ShipmentPriority = 'urgent' | 'high' | 'medium' | 'low';

/**
 * Shipment Status Values
 */
export type ShipmentStatus =
  | 'pending'
  | 'assigned'
  | 'in_transit'
  | 'delivered'
  | 'failed'
  | 'cancelled';

/**
 * Driver Status Values
 */
export type DriverStatus = 'active' | 'on_route' | 'offline' | 'suspended';

/**
 * Vehicle Type Values
 */
export type VehicleType = 'motorcycle' | 'truck' | 'van' | 'bicycle';

/**
 * Vehicle Status Values
 */
export type VehicleStatus = 'available' | 'in_use' | 'maintenance' | 'out_of_service';

/**
 * Knowledge Document Categories
 */
export type KnowledgeCategory =
  | 'traffic_congestion_hotspots'
  | 'traffic_alternative_routes'
  | 'traffic_seasonal_patterns'
  | 'maintenance_schedules'
  | 'vehicle_performance_data';

/**
 * AI Metadata for Shipments
 */
export interface AIMetadata {
  assignedByAI: boolean;
  confidenceScore: number;
  reasoning: string;
  modelUsed: string;
}
