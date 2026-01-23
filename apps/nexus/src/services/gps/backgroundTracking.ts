/**
 * NEXUS Mobile App - GPS Background Tracking Service
 *
 * Handles GPS tracking in the background for route navigation.
 * Includes location updates, network status checks, and geofence validation.
 *
 * @module src/services/gps/backgroundTracking
 */

import * as Location from 'expo-location';
import * as Network from 'expo-network';
import type { DeliveryCoordinates } from '../../types';

// GPS Configuration
export const GPS_CONFIG = {
  ACCURACY: Location.Accuracy.BestForNavigation,
  UPDATE_INTERVAL: 10000, // 10 seconds
  MINIMUM_DISTANCE: 5, // meters
  GEOFENCE_RADIUS: 100, // meters
  TELEPORTATION_THRESHOLD: 200, // km/h - speed threshold for fraud detection
} as const;

/**
 * Check network connectivity status
 */
export async function checkNetworkStatus(): Promise<boolean> {
  try {
    const networkState = await Network.getNetworkStateAsync();
    return networkState.isInternetReachable === true;
  } catch (error) {
    console.error('Failed to check network status:', error);
    return false;
  }
}

/**
 * Request location permissions
 */
export async function requestLocationPermissions(): Promise<Location.PermissionStatus> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status;
  } catch (error) {
    console.error('Failed to request location permissions:', error);
    return Location.PermissionStatus.DENIED;
  }
}

/**
 * Get current location with best accuracy
 */
export async function getCurrentLocation(): Promise<Location.LocationObject | null> {
  try {
    const hasPermission = await requestLocationPermissions();
    if (hasPermission !== Location.PermissionStatus.GRANTED) {
      throw new Error('Location permission not granted');
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: GPS_CONFIG.ACCURACY,
    });

    return location;
  } catch (error) {
    console.error('Failed to get current location:', error);
    return null;
  }
}

/**
 * Calculate distance between two coordinates in meters using Haversine formula
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Check if location is within geofence
 */
export function isWithinGeofence(
  current: DeliveryCoordinates,
  target: DeliveryCoordinates,
  radius: number = GPS_CONFIG.GEOFENCE_RADIUS
): boolean {
  const distance = calculateDistance(current.lat, current.lng, target.lat, target.lng);
  return distance <= radius;
}

/**
 * Format distance for display
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

/**
 * Detect potential GPS spoofing/teleportation
 */
export function detectTeleportation(
  prevLocation: DeliveryCoordinates,
  currLocation: DeliveryCoordinates,
  timeDiffMs: number
): { isTeleportation: boolean; speed: number } {
  const distance = calculateDistance(
    prevLocation.lat,
    prevLocation.lng,
    currLocation.lat,
    currLocation.lng
  );

  const timeDiffSeconds = timeDiffMs / 1000;
  const speed = timeDiffSeconds > 0 ? (distance / timeDiffSeconds) * 3.6 : 0; // km/h

  return {
    isTeleportation: speed > GPS_CONFIG.TELEPORTATION_THRESHOLD,
    speed,
  };
}

/**
 * Start background location tracking
 * Note: This requires proper configuration in app.json
 */
export let locationSubscription: Location.LocationSubscription | null = null;

export async function startBackgroundTracking(
  callback: (location: Location.LocationObject) => void
): Promise<void> {
  try {
    const hasPermission = await requestLocationPermissions();
    if (hasPermission !== Location.PermissionStatus.GRANTED) {
      throw new Error('Location permission not granted');
    }

    locationSubscription = await Location.watchPositionAsync(
      {
        accuracy: GPS_CONFIG.ACCURACY,
        distanceInterval: GPS_CONFIG.MINIMUM_DISTANCE,
        timeInterval: GPS_CONFIG.UPDATE_INTERVAL,
      },
      callback
    );
  } catch (error) {
    console.error('Failed to start background tracking:', error);
    throw error;
  }
}

/**
 * Stop background location tracking
 */
export function stopBackgroundTracking(): void {
  if (locationSubscription) {
    locationSubscription.remove();
    locationSubscription = null;
  }
}
