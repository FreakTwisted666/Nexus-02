/**
 * GPS Telemetry Processor Service
 *
 * Processes GPS location updates and generates telemetry data.
 * Handles idle detection, movement analysis, and mock location detection.
 *
 * @module services/gps/telemetryProcessor
 */

import * as Location from 'expo-location';
import type { GPSLocation } from './foregroundTracking';
import { calculateDistance, GPS_IDLE_THRESHOLD_MS } from './foregroundTracking';

/**
 * Process location update and generate telemetry
 */
export interface ProcessedLocationData {
  gpsLocation: GPSLocation;
  hasMoved: boolean;
  isMock: boolean;
  speedKmh: number | null;
}

/**
 * Handle location update processing
 */
export async function processLocationUpdate(
  location: Location.LocationObject,
  getBatteryLevelFn: () => Promise<number | null>,
  previousLocationRef: { current: { lat: number; lng: number; time: number } | null },
  lastMovementTimeRef: { current: number }
): Promise<ProcessedLocationData> {
  // Check for mock location
  const isMock = location.mocked ?? false;

  // Get current battery level
  const currentBatteryLevel = await getBatteryLevelFn();

  // Convert speed from m/s to km/h for display
  const speedKmh =
    location.coords.speed !== null && location.coords.speed !== undefined
      ? location.coords.speed * 3.6
      : null;

  // Check for movement (for idle detection)
  const currentLat = location.coords.latitude ?? 0;
  const currentLng = location.coords.longitude ?? 0;
  const hasMoved =
    previousLocationRef.current === null ||
    calculateDistance(
      previousLocationRef.current.lat,
      previousLocationRef.current.lng,
      currentLat,
      currentLng
    ) > 10; // Moved more than 10 meters

  if (hasMoved && speedKmh !== null && speedKmh > 1) {
    // Moving faster than 1 km/h
    lastMovementTimeRef.current = Date.now();
  }

  // Store for next comparison
  previousLocationRef.current = {
    lat: currentLat,
    lng: currentLng,
    time: Date.now(),
  };

  // Create GPS location object
  const gpsLocation: GPSLocation = {
    latitude: currentLat,
    longitude: currentLng,
    accuracy: location.coords.accuracy ?? 0,
    speed: speedKmh,
    heading: location.coords.heading ?? null,
    altitude: location.coords.altitude ?? null,
    timestamp: location.timestamp ?? Date.now(),
    batteryLevel: currentBatteryLevel ?? undefined,
  };

  return {
    gpsLocation,
    hasMoved,
    isMock,
    speedKmh,
  };
}

/**
 * Check if driver is idle (no movement for >5 minutes)
 */
export function checkIdleStatus(
  lastMovementTime: number,
  isCurrentlyIdle: boolean
): { isIdle: boolean; message: string } {
  const now = Date.now();
  const timeSinceLastMovement = now - lastMovementTime;

  if (timeSinceLastMovement > GPS_IDLE_THRESHOLD_MS && !isCurrentlyIdle) {
    return {
      isIdle: true,
      message: 'Driver idle detected - reducing GPS update frequency',
    };
  } else if (timeSinceLastMovement <= GPS_IDLE_THRESHOLD_MS && isCurrentlyIdle) {
    return {
      isIdle: false,
      message: 'Driver is moving - resuming normal GPS update frequency',
    };
  }

  return { isIdle: isCurrentlyIdle, message: '' };
}

/**
 * Validate GPS accuracy
 */
export function validateGPSAccuracy(accuracy: number | null | undefined): boolean {
  if (accuracy === null || accuracy === undefined) {
    return false;
  }
  return accuracy <= 100; // Accept accuracy within 100 meters
}

/**
 * Detect significant location change
 */
export function detectSignificantChange(
  prevLocation: GPSLocation | null,
  currentLocation: GPSLocation
): {
  significantChange: boolean;
  distance: number;
} {
  if (!prevLocation) {
    return { significantChange: false, distance: 0 };
  }

  const distance = calculateDistance(
    prevLocation.latitude,
    prevLocation.longitude,
    currentLocation.latitude,
    currentLocation.longitude
  );

  // Consider 100 meters as significant change
  return {
    significantChange: distance > 100,
    distance,
  };
}
