/**
 * GPS Foreground Tracking Service
 *
 * Handles foreground GPS location tracking for the Driver App.
 * Manages location subscriptions, battery monitoring, and idle detection.
 *
 * @module services/gps/foregroundTracking
 */

import * as Location from 'expo-location';
import * as Battery from 'expo-battery';

// Constants for GPS tracking configuration
export const GPS_UPDATE_INTERVAL_MS = 10000; // 10 seconds (foreground)
export const GPS_DISTANCE_FILTER_METERS = 5; // 5 meters minimum distance
export const GPS_IDLE_THRESHOLD_MS = 300000; // 5 minutes of no movement = idle
export const GPS_IDLE_UPDATE_INTERVAL_MS = 60000; // 60 seconds when idle
export const GPS_ACCURACY_THRESHOLD = 100; // meters
export const BATTERY_CHECK_INTERVAL = 60000; // Check battery every minute

/**
 * GPS location data structure
 */
export interface GPSLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
  speed: number | null; // m/s
  heading: number | null; // degrees 0-359
  altitude: number | null;
  timestamp: number;
  batteryLevel?: number; // 0-100
}

/**
 * Get battery level
 */
export async function getBatteryLevel(): Promise<number | null> {
  try {
    const batteryLevel = await Battery.getBatteryLevelAsync();
    return Math.round(batteryLevel * 100);
  } catch (err) {
    console.warn('Failed to get battery level:', err);
    return null;
  }
}

/**
 * Check if device is in battery saver mode
 */
export async function checkBatterySaver(): Promise<boolean> {
  try {
    const batteryState = await Battery.getBatteryStateAsync();
    return batteryState === Battery.BatteryStateType.Low;
  } catch (err) {
    console.warn('Failed to check battery saver status:', err);
    return false;
  }
}

/**
 * Request location permissions
 */
export async function requestPermissions(): Promise<Location.LocationPermissionResponse> {
  try {
    const foregroundPermission = await Location.requestForegroundPermissionsAsync();

    if (foregroundPermission.status !== Location.PermissionStatus.GRANTED) {
      return foregroundPermission;
    }

    const backgroundPermission = await Location.requestBackgroundPermissionsAsync();

    if (backgroundPermission.status !== Location.PermissionStatus.GRANTED) {
      return backgroundPermission;
    }

    return backgroundPermission;
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error';
    throw new Error(`Permission request failed: ${errorMsg}`);
  }
}

/**
 * Get latest location (one-time)
 */
export async function getLatestLocation(): Promise<GPSLocation> {
  try {
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation,
    });

    return {
      latitude: location.coords.latitude ?? 0,
      longitude: location.coords.longitude ?? 0,
      accuracy: location.coords.accuracy ?? 0,
      speed: location.coords.speed ?? null,
      heading: location.coords.heading ?? null,
      altitude: location.coords.altitude ?? null,
      timestamp: location.timestamp ?? Date.now(),
    };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error';
    throw new Error(`Failed to get location: ${errorMsg}`);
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

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}
