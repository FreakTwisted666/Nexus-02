/**
 * NEXUS Fleet Management Platform
 *
 * AI Actions Module Exports
 *
 * Exports all AI-related actions and types for the mobile app.
 *
 * @module convex/ai
 */

// Export actions
export * from './actions';

// Re-export default with named exports for convenience
export { default as aiActions } from './actions';
export { shipmentMagicFill, generateShipmentSummary } from './actions';

// Export types
export type {
  MagicFillResult,
  ShipmentSummaryResult,
  PackageDimensions,
  ShipmentPriority,
} from './actions';

// Re-export existing AI actions
export { autoDispatch } from './autoDispatch';
export type { AutoDispatchResult } from './autoDispatch';

export { runManagerAssistant } from './runManagerAssistant';
export type {
  ManagerAssistantMessage,
  ManagerAssistantMessageRole,
  RunManagerAssistantResult,
} from './runManagerAssistant';
