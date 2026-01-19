/**
 * GPS Log Validation Utilities
 *
 * Provides validation functions for GPS data including coordinate validation,
 * timestamp checks, and accuracy verification. Ensures data integrity before
 * storing GPS logs in the database.
 *
 * @module convex/gps_logs/validation
 */

import { v } from "convex/values";

/**
 * GPS log input schema for mutations
 *
 * Matches the gps_logs table schema with additional validation rules
 */
export const gpsLogInput = v.object({
  lat: v.number(),
  lng: v.number(),
  timestamp: v.number(),
  accuracy: v.number(),
  speed: v.optional(v.number()),
  heading: v.optional(v.number()),
  isMockLocation: v.optional(v.boolean()),
  isVPNDetected: v.optional(v.boolean()),
  batteryLevel: v.optional(v.number()),
});

/**
 * Batch GPS log input schema
 *
 * Allows multiple GPS points to be logged in a single mutation
 */
export const batchGpsLogInput = v.object({
  logs: v.array(gpsLogInput),
});

/**
 * Validation result with optional error message
 */
export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates latitude coordinate
 *
 * **Time complexity:** O(1)
 *
 * **Edge cases:**
 * - Rejects `NaN` and non-numeric values.
 * - Allows boundary values (-90 and 90).
 *
 * @param lat - Latitude value to validate
 * @returns Validation result
 *
 * @example
 * ```typescript
 * const result = validateLatitude(14.5995); // Manila
 * // { isValid: true }
 *
 * const invalid = validateLatitude(95);
 * // { isValid: false, error: "Latitude must be between -90 and 90 degrees" }
 * ```
 */
export function validateLatitude(lat: number): ValidationResult {
  if (typeof lat !== "number" || isNaN(lat)) {
    return {
      isValid: false,
      error: "Latitude must be a valid number",
    };
  }

  if (lat < -90 || lat > 90) {
    return {
      isValid: false,
      error: `Latitude must be between -90 and 90 degrees, got ${lat}`,
    };
  }

  return { isValid: true };
}

/**
 * Validates longitude coordinate
 *
 * **Time complexity:** O(1)
 *
 * **Edge cases:**
 * - Rejects `NaN` and non-numeric values.
 * - Allows boundary values (-180 and 180).
 *
 * @param lng - Longitude value to validate
 * @returns Validation result
 *
 * @example
 * ```typescript
 * const result = validateLongitude(120.9842); // Manila
 * // { isValid: true }
 *
 * const invalid = validateLongitude(185);
 * // { isValid: false, error: "Longitude must be between -180 and 180 degrees" }
 * ```
 */
export function validateLongitude(lng: number): ValidationResult {
  if (typeof lng !== "number" || isNaN(lng)) {
    return {
      isValid: false,
      error: "Longitude must be a valid number",
    };
  }

  if (lng < -180 || lng > 180) {
    return {
      isValid: false,
      error: `Longitude must be between -180 and 180 degrees, got ${lng}`,
    };
  }

  return { isValid: true };
}

/**
 * Validates GPS coordinate pair
 *
 * **Time complexity:** O(1)
 *
 * **Edge cases:**
 * - Returns the first failing validation result (latitude is checked before longitude).
 *
 * @param lat - Latitude value
 * @param lng - Longitude value
 * @returns Validation result
 *
 * @example
 * ```typescript
 * validateCoordinates(14.5995, 120.9842); // { isValid: true }
 * validateCoordinates(95, 120.9842); // { isValid: false, error: "Latitude must be between -90 and 90 degrees, got 95" }
 * ```
 */
export function validateCoordinates(lat: number, lng: number): ValidationResult {
  const latResult = validateLatitude(lat);
  if (!latResult.isValid) {
    return latResult;
  }

  const lngResult = validateLongitude(lng);
  if (!lngResult.isValid) {
    return lngResult;
  }

  return { isValid: true };
}

/**
 * Validates that a timestamp is recent (within 5 minutes of current time)
 *
 * This prevents stale GPS data from being logged and ensures near-real-time
 * telemetry for accurate fleet tracking.
 *
 * @param timestamp - Unix timestamp in milliseconds to validate
 * @param maxAgeMs - Maximum age in milliseconds (default: 5 minutes)
 * @returns Validation result
 *
 * @example
 * ```typescript
 * const now = Date.now();
 * const result = validateTimestamp(now); // { isValid: true }
 *
 * const old = validateTimestamp(now - 10 * 60 * 1000); // 10 minutes ago
 * // { isValid: false, error: "Timestamp is too old" }
 * ```
 */
export function validateTimestamp(
  timestamp: number,
  maxAgeMs: number = 5 * 60 * 1000 // 5 minutes
): ValidationResult {
  if (typeof timestamp !== "number" || isNaN(timestamp)) {
    return {
      isValid: false,
      error: "Timestamp must be a valid number",
    };
  }

  const now = Date.now();
  const age = now - timestamp;

  // Check if timestamp is in the future (allow 30 seconds clock skew)
  if (timestamp > now + 30000) {
    return {
      isValid: false,
      error: `Timestamp is in the future: ${new Date(timestamp).toISOString()}`,
    };
  }

  // Check if timestamp is too old
  if (age > maxAgeMs) {
    const ageMinutes = Math.round(age / 60000);
    return {
      isValid: false,
      error: `Timestamp is too old (${ageMinutes} minutes ago). Maximum age is ${Math.round(maxAgeMs / 60000)} minutes`,
    };
  }

  return { isValid: true };
}

/**
 * Validates GPS accuracy field
 *
 * Accuracy should be a positive number representing the horizontal accuracy
 * of the GPS fix in meters. Lower values indicate better accuracy.
 *
 * @param accuracy - Accuracy value in meters
 * @returns Validation result
 *
 * @example
 * ```typescript
 * const result = validateAccuracy(10); // Good accuracy
 * // { isValid: true }
 *
 * const invalid = validateAccuracy(-5);
 * // { isValid: false, error: "Accuracy must be a positive number" }
 * ```
 */
export function validateAccuracy(accuracy: number): ValidationResult {
  if (typeof accuracy !== "number" || isNaN(accuracy)) {
    return {
      isValid: false,
      error: "Accuracy must be a valid number",
    };
  }

  if (accuracy < 0) {
    return {
      isValid: false,
      error: `Accuracy must be a positive number, got ${accuracy}`,
    };
  }

  // Warn about very poor accuracy (but don't reject)
  if (accuracy > 100) {
    // This is a warning, not a validation error
    // The caller can decide whether to log this warning
  }

  return { isValid: true };
}

/**
 * Validates a complete GPS log entry
 *
 * Performs comprehensive validation of all GPS log fields including
 * coordinates, timestamp, and accuracy.
 *
 * **Time complexity:** O(1)
 *
 * **Edge cases:**
 * - This validator only checks the required fields (`lat`, `lng`, `timestamp`, `accuracy`).
 * - Optional telemetry fields (speed/heading/battery) should be validated separately via `validateOptionalFields()`.
 *
 * @param log - GPS log object to validate
 * @returns Validation result
 *
 * @example
 * ```typescript
 * const log = {
 *   lat: 14.5995,
 *   lng: 120.9842,
 *   timestamp: Date.now(),
 *   accuracy: 10,
 * };
 *
 * const result = validateGPSLog(log);
 * // { isValid: true }
 * ```
 */
export function validateGPSLog(log: {
  lat: number;
  lng: number;
  timestamp: number;
  accuracy: number;
}): ValidationResult {
  // Validate coordinates
  const coordResult = validateCoordinates(log.lat, log.lng);
  if (!coordResult.isValid) {
    return coordResult;
  }

  // Validate timestamp
  const timeResult = validateTimestamp(log.timestamp);
  if (!timeResult.isValid) {
    return timeResult;
  }

  // Validate accuracy
  const accResult = validateAccuracy(log.accuracy);
  if (!accResult.isValid) {
    return accResult;
  }

  return { isValid: true };
}

/**
 * Checks if GPS accuracy is acceptable for fleet operations
 *
 * Returns true if accuracy is good enough for reliable tracking.
 * Accuracy > 100m is considered poor but still acceptable for some use cases.
 * Accuracy > 500m is considered unacceptable.
 *
 * @param accuracy - Accuracy value in meters
 * @returns True if accuracy is acceptable
 *
 * @example
 * ```typescript
 * const isGood = isAccuracyAcceptable(10); // true
 * const isPoor = isAccuracyAcceptable(200); // true (but poor)
 * const isBad = isAccuracyAcceptable(600); // false
 * ```
 */
export function isAccuracyAcceptable(accuracy: number): boolean {
  return accuracy > 0 && accuracy <= 500;
}

/**
 * Validates optional GPS fields (speed, heading, battery)
 *
 * @param speed - Optional speed in m/s
 * @param heading - Optional heading in degrees (0-359)
 * @param batteryLevel - Optional battery level (0-100)
 * @returns Validation result
 */
export function validateOptionalFields(
  speed?: number,
  heading?: number,
  batteryLevel?: number
): ValidationResult {
  if (speed !== undefined) {
    if (typeof speed !== "number" || isNaN(speed) || speed < 0) {
      return {
        isValid: false,
        error: "Speed must be a non-negative number",
      };
    }

    // Warn about unrealistic speeds (> 200 km/h = ~55 m/s)
    // This is for data quality, not fraud detection
    if (speed > 55.56) {
      // Speed is suspicious but we'll log it for fraud detection to analyze
    }
  }

  if (heading !== undefined) {
    if (typeof heading !== "number" || isNaN(heading)) {
      return {
        isValid: false,
        error: "Heading must be a valid number",
      };
    }

    // Heading should be 0-359 degrees
    if (heading < 0 || heading >= 360) {
      return {
        isValid: false,
        error: `Heading must be between 0 and 359 degrees, got ${heading}`,
      };
    }
  }

  if (batteryLevel !== undefined) {
    if (typeof batteryLevel !== "number" || isNaN(batteryLevel)) {
      return {
        isValid: false,
        error: "Battery level must be a valid number",
      };
    }

    if (batteryLevel < 0 || batteryLevel > 100) {
      return {
        isValid: false,
        error: `Battery level must be between 0 and 100, got ${batteryLevel}`,
      };
    }
  }

  return { isValid: true };
}
