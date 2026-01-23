/**
 * NEXUS Mobile App - GPS Tracking Hook
 *
 * Custom hook for GPS tracking during route navigation.
 * Manages location updates, tracking state, and permissions.
 *
 * @module src/hooks/useGPSTracking
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import * as Location from 'expo-location';
import {
  startBackgroundTracking,
  stopBackgroundTracking,
  requestLocationPermissions,
  type LocationSubscription,
} from '../services/gps/backgroundTracking';

interface UseGPSTrackingOptions {
  updateInterval?: number;
  minDistance?: number;
}

interface UseGPSTrackingReturn {
  isTracking: boolean;
  currentLocation: Location.LocationObject | null;
  lastUpdateTime: number | undefined;
  error: string | null;
  startTracking: () => Promise<void>;
  stopTracking: () => void;
  getLatestLocation: () => Promise<Location.LocationObject | null>;
  requestPermissions: () => Promise<Location.PermissionStatus>;
}

/**
 * GPS Tracking Hook
 *
 * @param convexClient - Convex client for submitting GPS logs
 * @param driverId - Driver ID for tracking attribution
 * @param options - Configuration options
 * @returns GPS tracking state and controls
 */
export function useGPSTracking(
  convexClient: any,
  driverId: string,
  options?: UseGPSTrackingOptions
): UseGPSTrackingReturn {
  const [isTracking, setIsTracking] = useState<boolean>(false);
  const [currentLocation, setCurrentLocation] = useState<Location.LocationObject | null>(null);
  const [lastUpdateTime, setLastUpdateTime] = useState<number | undefined>();
  const [error, setError] = useState<string | null>(null);

  const subscriptionRef = useRef<LocationSubscription | null>(null);
  const driverIdRef = useRef(driverId);

  // Update driver ID ref when it changes
  useEffect(() => {
    driverIdRef.current = driverId;
  }, [driverId]);

  /**
   * Handle location updates
   */
  const handleLocationUpdate = useCallback((location: Location.LocationObject) => {
    setCurrentLocation(location);
    setLastUpdateTime(Date.now());
    setError(null);

    // In production, submit to Convex
    // Example:
    // convexClient.mutation('gps_logs:insert', {
    //   driverId: driverIdRef.current,
    //   latitude: location.coords.latitude,
    //   longitude: location.coords.longitude,
    //   accuracy: location.coords.accuracy,
    //   timestamp: Date.now(),
    // });
  }, []);

  /**
   * Start GPS tracking
   */
  const startTracking = useCallback(async () => {
    try {
      setError(null);

      const permissionStatus = await requestLocationPermissions();
      if (permissionStatus !== Location.PermissionStatus.GRANTED) {
        setError('Location permission not granted');
        return;
      }

      await startBackgroundTracking(handleLocationUpdate);
      setIsTracking(true);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to start tracking';
      setError(errorMessage);
      console.error('Failed to start GPS tracking:', err);
    }
  }, [handleLocationUpdate]);

  /**
   * Stop GPS tracking
   */
  const stopTracking = useCallback(() => {
    stopBackgroundTracking();
    subscriptionRef.current = null;
    setIsTracking(false);
  }, []);

  /**
   * Get latest location without starting tracking
   */
  const getLatestLocation = useCallback(async () => {
    try {
      const permissionStatus = await requestLocationPermissions();
      if (permissionStatus !== Location.PermissionStatus.GRANTED) {
        setError('Location permission not granted');
        return null;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation,
      });

      handleLocationUpdate(location);
      return location;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get location';
      setError(errorMessage);
      return null;
    }
  }, [handleLocationUpdate]);

  /**
   * Request location permissions
   */
  const requestPermissions = useCallback(async () => {
    return await requestLocationPermissions();
  }, []);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      stopTracking();
    };
  }, [stopTracking]);

  return {
    isTracking,
    currentLocation,
    lastUpdateTime,
    error,
    startTracking,
    stopTracking,
    getLatestLocation,
    requestPermissions,
  };
}
