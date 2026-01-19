/**
 * Haversine Distance Calculation Utilities
 *
 * Provides functions for calculating distances between GPS coordinates
 * using the Haversine formula, which accounts for the Earth's curvature.
 * Essential for detecting teleportation fraud in fleet tracking.
 *
 * @module convex/gps_logs/haversine
 */

/**
 * Earth's radius in kilometers
 *
 * Using the WGS84 ellipsoid mean radius
 */
const EARTH_RADIUS_KM = 6371;

/**
 * Earth's radius in meters
 */
const EARTH_RADIUS_M = 6371000;

/**
 * Result of distance calculation
 */
export interface DistanceResult {
  distanceKm: number;
  distanceM: number;
}

/**
 * Result of speed calculation
 */
export interface SpeedResult {
  speedKmh: number;
  speedMs: number;
}

/**
 * Teleportation detection result
 */
export interface TeleportationResult {
  isTeleportation: boolean;
  speedKmh: number;
  distanceKm: number;
  timeSeconds: number;
  confidence: "LOW" | "MEDIUM" | "HIGH";
  evidence: string;
}

/**
 * Minimal GPS point used for teleportation detection.
 */
export interface GPSPoint {
  lat: number;
  lng: number;
  timestampMs: number;
}

/**
 * Converts degrees to radians
 *
 * @param degrees - Angle in degrees
 * @returns Angle in radians
 */
function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculates the great-circle distance between two GPS coordinates
 * using the Haversine formula.
 *
 * The Haversine formula calculates the shortest distance over the Earth's surface,
 * giving an "as-the-crow-flies" distance that ignores obstacles and elevation changes.
 *
 * **Time complexity:** O(1)
 *
 * **Edge cases:**
 * - This function does not validate coordinate ranges; pass validated latitude/longitude when required.
 * - Identical points return 0 distance.
 * - NaN/Infinity inputs will propagate through trigonometric operations and may produce NaN output.
 *
 * @param lat1 - Latitude of first point in decimal degrees
 * @param lng1 - Longitude of first point in decimal degrees
 * @param lat2 - Latitude of second point in decimal degrees
 * @param lng2 - Longitude of second point in decimal degrees
 * @returns Distance result in kilometers and meters
 *
 * @example
 * ```typescript
 * // Distance between Manila (14.5995, 120.9842) and Makati (14.5547, 121.0244)
 * const result = haversineDistance(14.5995, 120.9842, 14.5547, 121.0244);
 * // { distanceKm: 6.84, distanceM: 6840 }
 * ```
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): DistanceResult {
  // Convert latitude and longitude from degrees to radians
  const lat1Rad = toRadians(lat1);
  const lat2Rad = toRadians(lat2);
  const deltaLat = toRadians(lat2 - lat1);
  const deltaLng = toRadians(lng2 - lng1);

  // Haversine formula
  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1Rad) *
      Math.cos(lat2Rad) *
      Math.sin(deltaLng / 2) *
      Math.sin(deltaLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  // Calculate distance in both kilometers and meters
  const distanceKm = EARTH_RADIUS_KM * c;
  const distanceM = EARTH_RADIUS_M * c;

  return {
    distanceKm: Math.round(distanceKm * 100) / 100, // Round to 2 decimal places
    distanceM: Math.round(distanceM),
  };
}

/**
 * Calculates speed between two GPS points given the time difference
 *
 * **Time complexity:** O(1)
 *
 * **Edge cases:**
 * - `timeMs` must be positive; a 0/negative time delta indicates invalid telemetry ordering or clock issues.
 *
 * @param distanceKm - Distance traveled in kilometers
 * @param timeMs - Time difference in milliseconds
 * @returns Speed result in km/h and m/s
 * @throws Error if `timeMs` is 0 or negative
 *
 * @example
 * ```typescript
 * // 10 km traveled in 10 minutes
 * const result = calculateSpeed(10, 10 * 60 * 1000);
 * // { speedKmh: 60, speedMs: 16.67 }
 * ```
 */
export function calculateSpeed(
  distanceKm: number,
  timeMs: number
): SpeedResult {
  if (timeMs <= 0) {
    throw new Error("Time difference must be positive");
  }

  // Convert milliseconds to hours
  const timeHours = timeMs / (1000 * 60 * 60);

  // Calculate speed in km/h
  const speedKmh = distanceKm / timeHours;

  // Convert to m/s
  const speedMs = speedKmh / 3.6;

  return {
    speedKmh: Math.round(speedKmh * 10) / 10, // Round to 1 decimal place
    speedMs: Math.round(speedMs * 100) / 100, // Round to 2 decimal places
  };
}

/**
 * Detects teleportation fraud by calculating speed between two GPS points
 *
 * Teleportation is detected when the calculated speed exceeds a realistic
 * threshold for ground vehicles. The NEXUS platform uses 200 km/h as the
 * threshold, which is well above any realistic speed for delivery vehicles
 * in the Philippines.
 *
 * **Time complexity:** O(1)
 *
 * **Edge cases:**
 * - `timeMs <= 0` returns a non-teleportation result with evidence describing invalid time.
 * - `timeMs < 10s` skips detection to reduce false positives from GPS jitter.
 * - Very small movement (< 10m) is treated as non-teleportation.
 *
 * @param lat1 - Latitude of first point
 * @param lng1 - Longitude of first point
 * @param lat2 - Latitude of second point
 * @param lng2 - Longitude of second point
 * @param timeMs - Time difference in milliseconds
 * @param thresholdKmh - Speed threshold for teleportation detection (default: 200 km/h)
 * @returns Teleportation detection result
 *
 * @example
 * ```typescript
 * // Normal movement: 5 km in 10 minutes = 30 km/h
 * const normal = detectTeleportation(14.5995, 120.9842, 14.6495, 120.9842, 10 * 60 * 1000);
 * // {
 * //   isTeleportation: false,
 * //   speedKmh: 30,
 * //   distanceKm: 5.55,
 * //   timeSeconds: 600,
 * //   confidence: "LOW",
 * //   evidence: "Speed 30 km/h is within normal range"
 * // }
 *
 * // Teleportation: 50 km in 1 minute = 3000 km/h (impossible)
 * const teleport = detectTeleportation(14.5995, 120.9842, 14.9995, 121.9842, 60 * 1000);
 * // {
 * //   isTeleportation: true,
 * //   speedKmh: 3000,
 * //   distanceKm: 50,
 * //   timeSeconds: 60,
 * //   confidence: "HIGH",
 * //   evidence: "Speed 3000 km/h exceeds teleportation threshold of 200 km/h"
 * // }
 * ```
 *
 * @example
 * ```typescript
 * // Object form (time delta derived from timestamps)
 * const prev = { lat: 14.5995, lng: 120.9842, timestampMs: Date.now() - 10 * 60 * 1000 };
 * const curr = { lat: 14.6495, lng: 120.9842, timestampMs: Date.now() };
 * const result = detectTeleportation(prev, curr, 200);
 * ```
 */
export function detectTeleportation(
  prev: GPSPoint,
  curr: GPSPoint,
  maxSpeedKmh?: number
): TeleportationResult;
export function detectTeleportation(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  timeMs: number,
  thresholdKmh?: number
): TeleportationResult;
export function detectTeleportation(
  ...args:
    | [prev: GPSPoint, curr: GPSPoint, maxSpeedKmh?: number]
    | [
        lat1: number,
        lng1: number,
        lat2: number,
        lng2: number,
        timeMs: number,
        thresholdKmh?: number,
      ]
): TeleportationResult {
  if (typeof args[0] === "object") {
    const [prev, curr, maxSpeedKmh = 200] = args;
    const timeMs = curr.timestampMs - prev.timestampMs;
    return detectTeleportation(prev.lat, prev.lng, curr.lat, curr.lng, timeMs, maxSpeedKmh);
  }

  const [lat1, lng1, lat2, lng2, timeMs, thresholdKmh = 200] = args;
  // Validate time difference
  if (timeMs <= 0) {
    return {
      isTeleportation: false,
      speedKmh: 0,
      distanceKm: 0,
      timeSeconds: 0,
      confidence: "LOW",
      evidence: "Invalid time difference (must be positive)",
    };
  }

  // If time difference is very small (< 10 seconds), skip detection
  // to avoid false positives from GPS jitter
  if (timeMs < 10000) {
    const distance = haversineDistance(lat1, lng1, lat2, lng2);
    return {
      isTeleportation: false,
      speedKmh: 0,
      distanceKm: distance.distanceKm,
      timeSeconds: timeMs / 1000,
      confidence: "LOW",
      evidence: `Time difference too small (${Math.round(timeMs / 1000)}s) for reliable speed calculation`,
    };
  }

  // Calculate distance
  const distance = haversineDistance(lat1, lng1, lat2, lng2);

  // If distance is very small (< 10 meters), it's not teleportation
  if (distance.distanceM < 10) {
    return {
      isTeleportation: false,
      speedKmh: 0,
      distanceKm: distance.distanceKm,
      timeSeconds: timeMs / 1000,
      confidence: "LOW",
      evidence: `Distance too small (${distance.distanceM}m) for teleportation detection`,
    };
  }

  // Calculate speed
  const speed = calculateSpeed(distance.distanceKm, timeMs);

  // Determine confidence based on how much the speed exceeds the threshold
  let confidence: "LOW" | "MEDIUM" | "HIGH" = "LOW";

  if (speed.speedKmh > thresholdKmh * 5) {
    // Speed > 1000 km/h (5x threshold) - HIGH confidence (impossible)
    confidence = "HIGH";
  } else if (speed.speedKmh > thresholdKmh * 2) {
    // Speed > 400 km/h (2x threshold) - MEDIUM confidence (highly unlikely)
    confidence = "MEDIUM";
  }

  // Determine if it's teleportation
  const isTeleportation = speed.speedKmh > thresholdKmh;

  // Generate evidence message
  let evidence: string;

  if (isTeleportation) {
    evidence = `Speed ${speed.speedKmh} km/h over ${Math.round(timeMs / 1000)}s exceeds teleportation threshold of ${thresholdKmh} km/h`;
  } else {
    evidence = `Speed ${speed.speedKmh} km/h is within normal range (threshold: ${thresholdKmh} km/h)`;
  }

  return {
    isTeleportation,
    speedKmh: speed.speedKmh,
    distanceKm: distance.distanceKm,
    timeSeconds: Math.round(timeMs / 1000),
    confidence,
    evidence,
  };
}

/**
 * Calculates bearing (direction) from one point to another
 *
 * Useful for tracking vehicle heading changes. Returns angle in degrees
 * from north (0°) clockwise.
 *
 * **Time complexity:** O(1)
 *
 * **Edge cases:**
 * - Identical points yield a bearing of 0° (undefined heading, normalized).
 *
 * @param lat1 - Latitude of starting point
 * @param lng1 - Longitude of starting point
 * @param lat2 - Latitude of destination point
 * @param lng2 - Longitude of destination point
 * @returns Bearing in degrees (0-359, where 0 = North, 90 = East)
 *
 * @example
 * ```typescript
 * // Bearing from Manila to Makati (approximately East)
 * const bearing = calculateBearing(14.5995, 120.9842, 14.5547, 121.0244);
 * // ~150 degrees (South-East)
 * ```
 */
export function calculateBearing(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const lat1Rad = toRadians(lat1);
  const lat2Rad = toRadians(lat2);
  const deltaLng = toRadians(lng2 - lng1);

  const y =
    Math.sin(deltaLng) * Math.cos(lat2Rad);
  const x =
    Math.cos(lat1Rad) * Math.sin(lat2Rad) -
    Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(deltaLng);

  const bearingRad = Math.atan2(y, x);
  const bearingDeg = (bearingRad * 180) / Math.PI;

  // Normalize to 0-360
  return (bearingDeg + 360) % 360;
}

/**
 * Calculates the midpoint between two GPS coordinates
 *
 * Useful for showing average position between two GPS readings.
 *
 * **Time complexity:** O(1)
 *
 * **Edge cases:**
 * - Longitudes are normalized to the range [-180, 180].
 * - For antipodal points, a midpoint is not unique; this function returns one valid great-circle midpoint.
 *
 * @param lat1 - Latitude of first point
 * @param lng1 - Longitude of first point
 * @param lat2 - Latitude of second point
 * @param lng2 - Longitude of second point
 * @returns Midpoint coordinates
 *
 * @example
 * ```typescript
 * const midpoint = calculateMidpoint(14.5995, 120.9842, 14.5547, 121.0244);
 * // { lat: ~14.5771, lng: ~121.0043 }
 * ```
 */
export function calculateMidpoint(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): { lat: number; lng: number } {
  const lat1Rad = toRadians(lat1);
  const lat2Rad = toRadians(lat2);
  const lng1Rad = toRadians(lng1);
  const lng2Rad = toRadians(lng2);

  const dLng = lng2Rad - lng1Rad;

  const Bx =
    Math.cos(lat2Rad) * Math.cos(dLng);
  const By =
    Math.cos(lat2Rad) * Math.sin(dLng);

  const lat3 = Math.atan2(
    Math.sin(lat1Rad) + Math.sin(lat2Rad),
    Math.sqrt(
      (Math.cos(lat1Rad) + Bx) * (Math.cos(lat1Rad) + Bx) + By * By
    )
  );

  const lng3 = lng1Rad + Math.atan2(By, Math.cos(lat1Rad) + Bx);

  return {
    lat: (lat3 * 180) / Math.PI,
    lng: ((lng3 * 180) / Math.PI + 540) % 360 - 180,
  };
}
