/**
 * NEXUS Mobile App - Location Utilities
 *
 * Utility functions for location calculations and formatting.
 * Re-exports shared functions from backgroundTracking and adds additional helpers.
 *
 * @module src/utils/locationUtils
 */

import type { DeliveryCoordinates } from '../types';
import {
  calculateDistance as calculateDistanceImpl,
  formatDistance as formatDistanceImpl,
  isWithinGeofence as isWithinGeofenceImpl,
} from '../services/gps/backgroundTracking';

// Re-export shared functions from backgroundTracking
export const calculateDistance = calculateDistanceImpl;
export const formatDistance = formatDistanceImpl;
export const isWithinGeofence = isWithinGeofenceImpl;

/**
 * Calculate distance between two coordinate objects
 */
export function calculateDistanceBetween(
  coord1: DeliveryCoordinates,
  coord2: DeliveryCoordinates
): number {
  return calculateDistance(coord1.lat, coord1.lng, coord2.lat, coord2.lng);
}

/**
 * Format distance with unit label
 * @param meters - Distance in meters
 * @returns Formatted distance with unit
 */
export function formatDistanceWithUnit(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} meters`;
  }
  return `${(meters / 1000).toFixed(1)} kilometers`;
}

/**
 * Calculate bearing between two coordinates
 * @param lat1 - First point latitude
 * @param lng1 - First point longitude
 * @param lat2 - Second point latitude
 * @param lng2 - Second point longitude
 * @returns Bearing in degrees (0-360)
 */
export function calculateBearing(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) -
            Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

  const θ = Math.atan2(y, x);
  const bearing = ((θ * 180) / Math.PI + 360) % 360;

  return bearing;
}

/**
 * Get compass direction from bearing
 * @param bearing - Bearing in degrees
 * @returns Compass direction (N, NE, E, etc.)
 */
export function getCompassDirection(bearing: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
}

/**
 * Calculate ETA based on distance and average speed
 * @param distanceMeters - Distance in meters
 * @param speedKmh - Average speed in km/h
 * @returns ETA in minutes
 */
export function calculateETA(distanceMeters: number, speedKmh: number = 30): number {
  if (speedKmh <= 0) return 0;
  const speedMs = speedKmh * 1000 / 3600; // Convert km/h to m/s
  const timeSeconds = distanceMeters / speedMs;
  return Math.ceil(timeSeconds / 60); // Return minutes
}

/**
 * Format ETA for display
 * @param minutes - ETA in minutes
 * @returns Formatted ETA string
 */
export function formatETA(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}
