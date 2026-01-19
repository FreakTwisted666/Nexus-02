/**
 * GPS Tracking Hook for Driver App
 *
 * Provides background location tracking with offline support, battery optimization,
 * and Convex integration for real-time fleet management.
 *
 * Features:
 * - Foreground location updates every 10 seconds (5-meter distance filter)
 * - Background location updates when route is active
 * - Mock location detection for fraud prevention
 * - Offline queuing with automatic sync on reconnect
 * - Battery-conscious tracking (pauses when not on route, reduces frequency when idle)
 * - Idle detection (>5 minutes no movement reduces update frequency)
 * - Battery level tracking included in GPS logs
 * - Network status monitoring for batch uploads
 *
 * @module src/hooks/useGPSTracking
 *
 * @deprecated This hook now imports from services/gps. Consider using
 *   the service functions directly for better testability.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import * as Location from 'expo-location';

// Import from GPS services
import {
  getBatteryLevel,
  checkBatterySaver,
  requestPermissions,
  getLatestLocation,
  calculateDistance,
  type GPSLocation,
  GPS_UPDATE_INTERVAL_MS,
  GPS_DISTANCE_FILTER_METERS,
  GPS_IDLE_UPDATE_INTERVAL_MS,
  BATTERY_CHECK_INTERVAL,
} from '../services/gps/foregroundTracking';

import {
  checkNetworkStatus,
  getOfflineQueue,
  saveToOfflineQueue,
  clearOfflineQueue,
  syncOfflineQueue as syncOfflineQueueFn,
  sendGPSLog,
  OFFLINE_QUEUE_KEY,
  NETWORK_CHECK_INTERVAL,
  SYNC_INTERVAL,
} from '../services/gps/backgroundTracking';

import {
  processLocationUpdate,
  checkIdleStatus,
  GPS_IDLE_THRESHOLD_MS,
} from '../services/gps/telemetryProcessor';

// Import logger from manager app (will be moved to shared later)
import { createLogger } from '../../../manager/src/utils/logger';

// Create logger for this hook
const logger = createLogger({ context: 'useGPSTracking' });

/**
 * Queued GPS point for offline storage
 */
interface QueuedGPSPoint {
  lat: number;
  lng: number;
  timestamp: number;
  accuracy: number;
  speed?: number;
  heading?: number;
  batteryLevel?: number;
}

/**
 * Hook return type
 */
interface UseGPSTrackingReturn {
  // Tracking state
  isTracking: boolean;
  isIdle: boolean; // true when no movement for >5 minutes
  currentLocation: GPSLocation | null;
  lastUpdateTime: number | null;

  // GPS telemetry (exposed for UI)
  speed: number | null; // Current speed in km/h
  heading: number | null; // Current heading in degrees
  accuracy: number | null; // GPS accuracy in meters
  batteryLevel: number | null; // Battery percentage 0-100

  // Error and network state
  error: string | null;
  isOnline: boolean;
  queueSize: number;

  // Control functions
  startTracking: (options?: { background?: boolean }) => Promise<void>;
  stopTracking: () => Promise<void>;
  getLatestLocation: () => Promise<GPSLocation | null>;
  requestPermissions: () => Promise<Location.LocationPermissionResponse>;
}

/**
 * Custom hook for GPS tracking with background updates
 *
 * @param convexClient - Convex client instance for mutations
 * @param driverId - Driver ID for logging
 * @returns GPS tracking state and control functions
 *
 * @example
 * ```typescript
 * const { isTracking, currentLocation, startTracking, stopTracking } = useGPSTracking(convex, driverId);
 *
 * // Start tracking when route begins
 * useEffect(() => {
 *   if (routeActive) {
 *     startTracking();
 *   }
 *   return () => stopTracking();
 * }, [routeActive]);
 * ```
 */
export function useGPSTracking(
  convexClient: any,
  driverId?: string
): UseGPSTrackingReturn {
  // State management
  const [isTracking, setIsTracking] = useState<boolean>(false);
  const [isIdle, setIsIdle] = useState<boolean>(false);
  const [currentLocation, setCurrentLocation] = useState<GPSLocation | null>(null);
  const [lastUpdateTime, setLastUpdateTime] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [queueSize, setQueueSize] = useState<number>(0);

  // GPS telemetry state (exposed for UI)
  const [speed, setSpeed] = useState<number | null>(null); // km/h
  const [heading, setHeading] = useState<number | null>(null); // degrees
  const [accuracy, setAccuracy] = useState<number | null>(null); // meters
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null); // 0-100

  // Refs for cleanup and tracking
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const batteryCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const networkCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const idleCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isMockLocationRef = useRef<boolean>(false);
  const appStateRef = useRef<string>('active');
  const lastMovementTimeRef = useRef<number>(Date.now());
  const previousLocationRef = useRef<{ lat: number; lng: number; time: number } | null>(null);

  /**
   * Check if driver is idle (no movement for >5 minutes)
   */
  const checkIdle = useCallback(async (): Promise<void> => {
    const { isIdle: shouldBeIdle } = checkIdleStatus(
      lastMovementTimeRef.current,
      isIdle
    );
    if (shouldBeIdle !== isIdle) {
      setIsIdle(shouldBeIdle);
      if (shouldBeIdle) {
        logger.info('Driver idle detected - reducing GPS update frequency');
      } else {
        logger.info('Driver is moving - resuming normal GPS update frequency');
      }
    }
  }, [isIdle]);

  /**
   * Handle location update
   */
  const handleLocationUpdate = useCallback(
    async (location: Location.LocationObject): Promise<void> => {
      try {
        // Process the location update
        const { gpsLocation, hasMoved, isMock, speedKmh } = await processLocationUpdate(
          location,
          getBatteryLevel,
          previousLocationRef,
          lastMovementTimeRef
        );

        // Update mock location ref
        isMockLocationRef.current = isMock;

        // Update telemetry state
        setSpeed(speedKmh);
        setHeading(gpsLocation.heading ?? null);
        setAccuracy(gpsLocation.accuracy ?? null);
        setBatteryLevel(gpsLocation.batteryLevel ?? null);

        // Update state
        setCurrentLocation(gpsLocation);
        setLastUpdateTime(Date.now());
        setError(null);

        // Send to Convex if online
        if (isOnline) {
          try {
            await sendGPSLog(
              convexClient,
              location,
              gpsLocation.batteryLevel ?? undefined,
              isMockLocationRef.current,
              saveToOfflineQueue
            );
          } catch (err) {
            // Network error - already queued in sendGPSLog
            logger.warn('Failed to send GPS log, queued for offline', { error: err instanceof Error ? err.message : String(err) });
          }
        } else {
          // Queue for offline
          await saveToOfflineQueue({
            lat: gpsLocation.latitude,
            lng: gpsLocation.longitude,
            timestamp: gpsLocation.timestamp,
            accuracy: gpsLocation.accuracy,
            speed: gpsLocation.speed ?? undefined,
            heading: gpsLocation.heading ?? undefined,
            batteryLevel: gpsLocation.batteryLevel ?? undefined,
          });
        }

        // Warn about mock location
        if (isMock) {
          setError('Mock location detected - this may indicate fraud');
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
        setError(`Location update failed: ${errorMsg}`);
        logger.error('Location update error', { errorMsg }, err);
      }
    },
    [isOnline, convexClient, getBatteryLevel, saveToOfflineQueue]
  );

  /**
   * Sync offline queue with wrapper for queue size tracking
   */
  const syncOfflineQueue = useCallback(async () => {
    await syncOfflineQueueFn(convexClient, isOnline);
    const queue = await getOfflineQueue();
    setQueueSize(queue.length);
  }, [convexClient, isOnline]);

  /**
   * Start GPS tracking
   */
  const startTracking = useCallback(async (options?: { background?: boolean }): Promise<void> => {
    try {
      // Check permissions first
      let foregroundStatus = await Location.getForegroundPermissionsAsync();
      if (foregroundStatus.status !== Location.PermissionStatus.GRANTED) {
        foregroundStatus = await requestPermissions();
      }

      if (foregroundStatus.status !== Location.PermissionStatus.GRANTED) {
        setError('Location permission required for tracking');
        return;
      }

      // Check background permission if requested
      if (options?.background) {
        const backgroundStatus = await Location.getBackgroundPermissionsAsync();
        if (backgroundStatus.status !== Location.PermissionStatus.GRANTED) {
          logger.warn('Background permission not granted - tracking will pause when app is inactive');
        }
      }

      // Get initial battery level
      const initialBattery = await getBatteryLevel();
      setBatteryLevel(initialBattery);

      // Determine update interval based on current state
      const updateInterval = isIdle ? GPS_IDLE_UPDATE_INTERVAL_MS : GPS_UPDATE_INTERVAL_MS;

      // Start location updates
      subscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: GPS_DISTANCE_FILTER_METERS, // 5 meters minimum distance
          timeInterval: updateInterval, // 10 seconds (or 60s when idle)
        },
        handleLocationUpdate
      );

      setIsTracking(true);
      setError(null);

      // Start battery level check
      batteryCheckIntervalRef.current = setInterval(async () => {
        const batteryLvl = await getBatteryLevel();
        setBatteryLevel(batteryLvl);

        const isBatterySaver = await checkBatterySaver();
        if (isBatterySaver && isTracking) {
          logger.warn('Battery saver detected - consider reducing GPS accuracy', { batteryLevel: batteryLvl });
        }
      }, BATTERY_CHECK_INTERVAL);

      // Start network status check
      networkCheckIntervalRef.current = setInterval(async () => {
        const online = await checkNetworkStatus();
        setIsOnline(online);
      }, NETWORK_CHECK_INTERVAL);

      // Start idle status check
      idleCheckIntervalRef.current = setInterval(async () => {
        await checkIdle();
      }, BATTERY_CHECK_INTERVAL);

      // Start offline queue sync
      syncIntervalRef.current = setInterval(async () => {
        await syncOfflineQueue();
      }, SYNC_INTERVAL);

      // Get initial location
      const initialLoc = await getLatestLocation();
      setCurrentLocation(initialLoc);
      setLastUpdateTime(Date.now());
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      setError(`Failed to start tracking: ${errorMsg}`);
      logger.error('Start tracking error', { errorMsg }, err);
    }
  }, [
    requestPermissions,
    handleLocationUpdate,
    checkBatterySaver,
    checkIdle,
    syncOfflineQueue,
    getLatestLocation,
    getBatteryLevel,
    isTracking,
    isIdle,
  ]);

  /**
   * Stop GPS tracking
   */
  const stopTracking = useCallback(async (): Promise<void> => {
    try {
      // Stop location updates
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }

      // Clear intervals
      if (batteryCheckIntervalRef.current) {
        clearInterval(batteryCheckIntervalRef.current);
        batteryCheckIntervalRef.current = null;
      }

      if (networkCheckIntervalRef.current) {
        clearInterval(networkCheckIntervalRef.current);
        networkCheckIntervalRef.current = null;
      }

      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }

      if (idleCheckIntervalRef.current) {
        clearInterval(idleCheckIntervalRef.current);
        idleCheckIntervalRef.current = null;
      }

      setIsTracking(false);
      setIsIdle(false);

      // Reset telemetry state
      setSpeed(null);
      setHeading(null);
      setAccuracy(null);

      // Final sync of offline queue
      await syncOfflineQueue();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      setError(`Failed to stop tracking: ${errorMsg}`);
      logger.error('Stop tracking error', { errorMsg }, err);
    }
  }, [syncOfflineQueue]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTracking();
    };
  }, [stopTracking]);

  // Check initial network status and queue size
  useEffect(() => {
    const initialize = async () => {
      const online = await checkNetworkStatus();
      setIsOnline(online);
      const queue = await getOfflineQueue();
      setQueueSize(queue.length);
    };

    initialize();
  }, [checkNetworkStatus, getOfflineQueue]);

  // Sync queue when coming back online
  useEffect(() => {
    if (isOnline && queueSize > 0) {
      syncOfflineQueue();
    }
  }, [isOnline, queueSize, syncOfflineQueue]);

  return {
    isTracking,
    isIdle,
    currentLocation,
    lastUpdateTime,
    speed,
    heading,
    accuracy,
    batteryLevel,
    error,
    isOnline,
    queueSize,
    startTracking,
    stopTracking,
    getLatestLocation,
    requestPermissions,
  };
}

export default useGPSTracking;
