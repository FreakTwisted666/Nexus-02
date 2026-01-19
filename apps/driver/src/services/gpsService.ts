/**
 * GPS Service
 *
 * Handles foreground and background location tracking for drivers
 */
import { Platform } from 'react-native';
import type { GPSLocation } from '../types';

export interface GPSConfig {
  updateInterval: number; // milliseconds
  fastestInterval: number; // milliseconds
  distanceFilter: number; // meters
  accuracy: 'high' | 'balanced' | 'low';
}

export class GPSService {
  private static watchId: number | null = null;
  private static isTracking = false;
  private static lastLocation: GPSLocation | null = null;
  private static locationCallback: ((location: GPSLocation) => void) | null = null;

  /**
   * Check if location services are enabled
   */
  static async isLocationEnabled(): Promise<boolean> {
    // For React Native, you would use expo-location or react-native-location
    // This is a simplified implementation
    return true;
  }

  /**
   * Request location permissions
   */
  static async requestPermissions(): Promise<boolean> {
    // In production, use expo-location:
    // const { status } = await Location.requestForegroundPermissionsAsync();
    // await Location.requestBackgroundPermissionsAsync();
    return true;
  }

  /**
   * Get current location once
   */
  static async getCurrentLocation(): Promise<GPSLocation | null> {
    try {
      // In production, use expo-location:
      // const location = await Location.getCurrentPositionAsync({
      //   accuracy: Location.Accuracy.High,
      // });
      
      // Mock implementation for now
      return {
        lat: 14.5547, // Makati
        lng: 121.0244,
        timestamp: Date.now(),
        accuracy: 10,
        speed: 0,
        heading: 0,
        isMockLocation: false,
        isVPNDetected: false,
      };
    } catch (error) {
      console.error('Failed to get current location:', error);
      return null;
    }
  }

  /**
   * Start location tracking
   */
  static async startTracking(
    callback: (location: GPSLocation) => void,
    config: Partial<GPSConfig> = {}
  ): Promise<boolean> {
    if (this.isTracking) {
      console.warn('GPS tracking already active');
      return true;
    }

    const defaultConfig: GPSConfig = {
      updateInterval: 30000, // 30 seconds
      fastestInterval: 15000,
      distanceFilter: 10, // 10 meters
      accuracy: 'high',
    };

    const finalConfig = { ...defaultConfig, ...config };
    this.locationCallback = callback;

    try {
      // In production, use expo-location:
      // this.watchId = await Location.watchPositionAsync(
      //   {
      //     accuracy: finalConfig.accuracy === 'high' 
      //       ? Location.Accuracy.BestForNavigation 
      //       : Location.Accuracy.Balanced,
      //     distanceInterval: finalConfig.distanceFilter,
      //     timeInterval: finalConfig.updateInterval,
      //   },
      //   (location) => {
      //     const gpsLocation: GPSLocation = {
      //       lat: location.coords.latitude,
      //       lng: location.coords.longitude,
      //       timestamp: location.timestamp,
      //       accuracy: location.coords.accuracy ?? 0,
      //       speed: location.coords.speed ?? undefined,
      //       heading: location.coords.heading ?? undefined,
      //       isMockLocation: location.mocked ?? false,
      //       isVPNDetected: false, // Checked separately
      //     };
      //     this.lastLocation = gpsLocation;
      //     callback(gpsLocation);
      //   }
      // );

      this.isTracking = true;
      return true;
    } catch (error) {
      console.error('Failed to start GPS tracking:', error);
      return false;
    }
  }

  /**
   * Stop location tracking
   */
  static stopTracking(): void {
    if (this.watchId !== null) {
      // In production, use expo-location:
      // Location.removeSubscription(this.watchId);
      this.watchId = null;
    }
    this.isTracking = false;
    this.locationCallback = null;
  }

  /**
   * Check if currently tracking
   */
  static isActive(): boolean {
    return this.isTracking;
  }

  /**
   * Get last known location
   */
  static getLastLocation(): GPSLocation | null {
    return this.lastLocation;
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  static calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number {
    const R = 6371e3; // Earth's radius in meters
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lng2 - lng1) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  /**
   * Check if within geofence radius
   */
  static isWithinGeofence(
    currentLat: number,
    currentLng: number,
    targetLat: number,
    targetLng: number,
    radiusMeters: number = 100
  ): boolean {
    const distance = this.calculateDistance(currentLat, currentLng, targetLat, targetLng);
    return distance <= radiusMeters;
  }
}
