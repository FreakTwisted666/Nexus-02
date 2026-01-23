/**
 * NEXUS Fleet Management Platform
 *
 * Convex Tools for Genkit AI Workflows - Barrel Export
 *
 * This file serves as a barrel export for all Convex-related tools.
 * Individual tools are organized into focused modules:
 * - shipmentTools.ts: Shipment data retrieval
 * - driverTools.ts: Driver profiles and GPS telemetry
 * - vehicleTools.ts: Vehicle capacity and maintenance data
 * - knowledgeTools.ts: RAG knowledge base operations
 *
 * Usage Pattern:
 * ```typescript
 * import { ai } from '../genkit.config';
 * import { getUnassignedShipments, tools } from './tools/convexTools';
 *
 * const result = await ai.tool('getUnassignedShipments')({ companyId: 'comp_123' });
 * ```
 *
 * @module ai/tools/convexTools
 */

// =============================================================================
// TYPE EXPORTS
// =============================================================================
export type { GenkitToolContext, GenkitFlowContext } from '../types/shared';

// Re-export as ConvexToolContext for backward compatibility
export type { GenkitToolContext as ConvexToolContext } from '../types/shared';

// =============================================================================
// SHIPMENT TOOLS
// =============================================================================
import {
  getUnassignedShipments,
  getShipmentById,
  getCompanyShipments,
  shipmentTools,
  shipmentToolMetadata,
} from './shipmentTools';

// =============================================================================
// DRIVER TOOLS
// =============================================================================
import {
  getActiveDrivers,
  getDriverLocation,
  getDriverById,
  getDriverByIdWithLocation,
  getGPSLogsForDriver,
  driverTools,
  driverToolMetadata,
} from './driverTools';

// =============================================================================
// VEHICLE TOOLS
// =============================================================================
import {
  getVehicleById,
  vehicleTools,
  vehicleToolMetadata,
} from './vehicleTools';

// =============================================================================
// KNOWLEDGE/RAG TOOLS
// =============================================================================
import {
  searchKnowledge,
  getKnowledgeByCategory,
  getTrafficPatternsForRoute,
  knowledgeTools,
  knowledgeToolMetadata,
} from './knowledgeTools';

// =============================================================================
// NAMED EXPORTS (for backward compatibility)
// =============================================================================

// Shipment Tools
export {
  getUnassignedShipments,
  getShipmentById,
  getCompanyShipments,
  shipmentTools,
  shipmentToolMetadata,
};

// Driver Tools
export {
  getActiveDrivers,
  getDriverLocation,
  getDriverById,
  getDriverByIdWithLocation,
  getGPSLogsForDriver,
  driverTools,
  driverToolMetadata,
};

// Vehicle Tools
export {
  getVehicleById,
  vehicleTools,
  vehicleToolMetadata,
};

// Knowledge Tools
export {
  searchKnowledge,
  getKnowledgeByCategory,
  getTrafficPatternsForRoute,
  knowledgeTools,
  knowledgeToolMetadata,
};

// =============================================================================
// AGGREGATE EXPORTS (for backward compatibility)
// =============================================================================

/**
 * Export all tools for easy importing
 * Provides backward compatibility with existing code
 */
export const tools = {
  // Shipment Tools
  getUnassignedShipments,
  getShipmentById,
  getCompanyShipments,

  // Driver Tools
  getActiveDrivers,
  getDriverLocation,
  getDriverById,
  getDriverByIdWithLocation,
  getGPSLogsForDriver,

  // Vehicle Tools
  getVehicleById,

  // Knowledge Tools
  searchKnowledge,
  getKnowledgeByCategory,
  getTrafficPatternsForRoute,
};

/**
 * Tool metadata for documentation and registration
 * Provides backward compatibility with existing code
 */
export const toolMetadata = {
  // Shipment Tools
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

  // Driver Tools
  getActiveDrivers: {
    category: 'drivers',
    description: 'Retrieve active drivers with GPS locations and performance metrics',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },
  getDriverLocation: {
    category: 'location',
    description: 'Retrieve latest GPS coordinates for a specific driver',
    requiresAuth: true,
    requiredRole: ['driver', 'manager', 'admin'],
  },
  getDriverById: {
    category: 'drivers',
    description: 'Retrieve complete driver profile by ID',
    requiresAuth: true,
    requiredRole: ['driver', 'manager', 'admin'],
  },
  getDriverByIdWithLocation: {
    category: 'drivers',
    description: 'Retrieve driver profile with latest GPS location',
    requiresAuth: true,
    requiredRole: ['driver', 'manager', 'admin'],
  },

  // Vehicle Tools
  getVehicleById: {
    category: 'vehicles',
    description: 'Retrieve vehicle information including capacity and maintenance data',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },

  // Knowledge Tools
  searchKnowledge: {
    category: 'knowledge',
    description: 'Perform vector similarity search on knowledge base',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },
  getKnowledgeByCategory: {
    category: 'knowledge',
    description: 'Retrieve all knowledge documents for a specific category',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },
  getTrafficPatternsForRoute: {
    category: 'knowledge',
    description: 'Retrieve traffic knowledge for specific locations on a route',
    requiresAuth: true,
    requiredRole: ['manager', 'admin'],
  },

  // GPS & Telemetry Tools
  getGPSLogsForDriver: {
    category: 'gps',
    description: 'Retrieve GPS logs for a driver within a time range',
    requiresAuth: true,
    requiredRole: ['driver', 'manager', 'admin'],
  },
};
