/**
 * GPS Logs Module - Index
 *
 * Central exports for the GPS logs module. Import functions from this file
 * for cleaner imports throughout the codebase.
 *
 * @module convex/gps_logs
 */

// Validation utilities
export {
  validateLatitude,
  validateLongitude,
  validateCoordinates,
  validateTimestamp,
  validateAccuracy,
  validateGPSLog,
  isAccuracyAcceptable,
  validateOptionalFields,
} from "./validation";

export { gpsLogInput, batchGpsLogInput } from "./validation";

// Haversine calculations
export {
  haversineDistance,
  calculateSpeed,
  detectTeleportation,
  calculateBearing,
  calculateMidpoint,
} from "./haversine";

export type {
  DistanceResult,
  SpeedResult,
  TeleportationResult,
} from "./haversine";

// Mutations (exported for reference, actual registration in Convex happens via file paths)
export { default as logGPSPoint } from "./logGPSPoint";
export { default as batchLogGPSPoints } from "./batchLogGPSPoints";
export { default as markMockLocation } from "./markMockLocation";
export { default as markVPNDetected } from "./markVPNDetected";

// Queries (exported for reference, actual registration in Convex happens via file paths)
export { default as getByDriver } from "./getByDriver";
export { default as getByTimeRange } from "./getByTimeRange";
export { default as getLatest } from "./getLatest";
export { default as getRouteHistory } from "./getRouteHistory";
