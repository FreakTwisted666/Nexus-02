/**
 * LLM-Callable Tools
 *
 * This directory contains tools that LLMs can invoke to interact with the system.
 * Tools bridge Genkit flows with Convex data and external APIs.
 *
 * Tool Categories:
 *
 * 1. Convex Tools (convexTools.ts - barrel export)
 *    Shipment Tools (shipmentTools.ts):
 *    - getUnassignedShipments: Retrieve pending shipments
 *    - getShipmentById: Retrieve complete shipment details
 *    - getCompanyShipments: Get all company shipments
 *
 *    Driver Tools (driverTools.ts):
 *    - getActiveDrivers: Fetch available drivers with GPS
 *    - getDriverLocation: Get latest GPS coordinates
 *    - getDriverById: Retrieve driver profile by ID
 *    - getDriverByIdWithLocation: Get driver with GPS location
 *    - getGPSLogsForDriver: Get GPS logs for time range
 *
 *    Vehicle Tools (vehicleTools.ts):
 *    - getVehicleById: Retrieve vehicle information
 *
 *    Knowledge Tools (knowledgeTools.ts):
 *    - searchKnowledge: Vector similarity search on knowledge base
 *    - getKnowledgeByCategory: Get knowledge documents by category
 *    - getTrafficPatternsForRoute: Get traffic patterns for route
 *
 * 2. External API Tools (externalApiTools.ts)
 *    - calculateRouteDistance: OpenRouteService routing
 *    - checkGeofenceViolation: GPS geofence validation
 *    - getTrafficConditions: Real-time traffic data
 *
 * 3. Traffic Tools (trafficTools.ts)
 *    - getTrafficPatterns: Traffic pattern information
 *    - estimateTravelTime: Travel time estimation
 *    - getTrafficAlerts: Current traffic alerts
 *
 * Tool Pattern:
 * ```typescript
 * export const myTool = ai.defineTool(
 *   {
 *     name: 'myTool',
 *     description: 'What this tool does',
 *     inputSchema: z.object({ ... }),
 *     outputSchema: z.object({ ... }),
 *   },
 *   async ({ param1, param2 }, context) => {
 *     // Access Convex via context.runQuery()
 *     const data = await context.runQuery('myQuery', { param1 });
 *     return { result: data };
 *   }
 * );
 * ```
 *
 * All tools must:
 * - Have clear descriptions for LLM understanding
 * - Use Zod schemas for validation
 * - Be pure functions (no side effects)
 * - Include JSDoc comments
 */

// ============================================================================
// CONVEX TOOLS (barrel export from convexTools.ts)
// ============================================================================
export {
  getUnassignedShipments,
  getActiveDrivers,
  getDriverLocation,
  getDriverById,
  getDriverByIdWithLocation,
  getShipmentById,
  getCompanyShipments,
  getVehicleById,
  searchKnowledge,
  getKnowledgeByCategory,
  getTrafficPatternsForRoute,
  getGPSLogsForDriver,
  tools,
  toolMetadata,
} from './convexTools';

// Direct module exports (optional - for more granular imports)
export { shipmentTools, shipmentToolMetadata } from './shipmentTools';
export { driverTools, driverToolMetadata } from './driverTools';
export { vehicleTools, vehicleToolMetadata } from './vehicleTools';
export { knowledgeTools, knowledgeToolMetadata } from './knowledgeTools';

// Shared constants
export { PRIORITY_ORDER, DEFAULT_LIMIT, MAX_EMBEDDING_DIMENSION } from './constants';

// Export types from individual modules
export type { ShipmentPriority, ShipmentStatus } from './shipmentTools';
export type { DriverStatus, GPSCoordinates, DriverLocation, DriverPerformanceMetrics } from './driverTools';
export type { VehicleType, VehicleStatus, VehicleCapacity } from './vehicleTools';
export type { KnowledgeCategory } from './knowledgeTools';
export { EMBEDDING_DIMENSION } from './knowledgeTools';

// Export shared types for use in flows
export type { GenkitToolContext, GenkitFlowContext } from '../types/shared';

// ============================================================================
// EXTERNAL API TOOLS
// ============================================================================
export {
  calculateRouteDistance,
  checkGeofenceViolation,
  getTrafficConditions,
  externalApiTools,
} from './externalApiTools.js';

export type {
  Coordinate,
  RouteDistanceOutputSchema,
  GeofenceViolationOutputSchema,
  TrafficConditionsOutputSchema,
} from './externalApiTools.js';

// ============================================================================
// TRAFFIC TOOLS
// ============================================================================
export {
  getTrafficPatterns,
  estimateTravelTime,
  getTrafficAlerts,
  trafficTools,
} from './trafficTools';
