/**
 * NEXUS Driver App - Mock Location Monitor Hook
 *
 * Monitors for mock location settings on the device.
 * This hook is responsible for:
 * - Checking if location data has the "mocked" flag
 * - Running periodic checks (every 30 seconds)
 * - Reporting mock location detection as high-severity fraud
 * - Triggering route pause on detection
 *
 * @module src/hooks/useMockLocationMonitor
 */

import { useState, useCallback, useRef } from 'react';
import type { FraudAlert } from '../types/fraudTypes';
import type { GPSLocationWithMetadata } from '../types/fraudTypes';
import { FRAUD_CONSTANTS } from '../types/fraudTypes';
import { createLogger } from '../utils/logger';

const logger = createLogger({ context: 'useMockLocationMonitor' });

/**
 * Parameters for the useMockLocationMonitor hook
 */
interface UseMockLocationMonitorParams {
  /** Current driver ID */
  driverId: string | null;
  /** Callback to report fraud (from useFraudReporter) */
  onFraudDetected: (alert: Omit<FraudAlert, 'id' | 'timestamp' | 'reported'>) => Promise<void>;
  /** Callback when route should be paused due to fraud */
  onRoutePaused?: (reason: string) => void;
}

/**
 * Return type for useMockLocationMonitor hook
 */
interface UseMockLocationMonitorReturn {
  /** Whether mock location is currently detected */
  isMockLocation: boolean;
  /** Timestamp of last check */
  lastCheck: number | null;
  /** Whether monitoring is active */
  isMonitoring: boolean;
  /** Manually trigger a mock location check */
  checkMockLocation: (location: GPSLocationWithMetadata | null) => Promise<boolean>;
  /** Start mock location monitoring */
  startMonitoring: () => void;
  /** Stop mock location monitoring */
  stopMonitoring: () => void;
}

/**
 * Mock location monitor hook
 *
 * Monitors for mock location settings and reports detection as high-severity fraud.
 *
 * @param params - Hook parameters
 * @returns Mock location monitor state and control functions
 *
 * @example
 * ```typescript
 * const { isMockLocation, checkMockLocation, startMonitoring, stopMonitoring } =
 *   useMockLocationMonitor({
 *     driverId: 'driver_123',
 *     onFraudDetected: reportFraud,
 *     onRoutePaused: (reason) => logger.warn('Route paused', { reason })
 *   });
 *
 * // Start monitoring
 * startMonitoring();
 *
 * // Check specific location
 * await checkMockLocation(currentLocation);
 * ```
 */
export function useMockLocationMonitor(
  params: UseMockLocationMonitorParams
): UseMockLocationMonitorReturn {
  const { driverId, onFraudDetected, onRoutePaused } = params;

  const [isMockLocation, setIsMockLocation] = useState<boolean>(false);
  const [lastCheck, setLastCheck] = useState<number | null>(null);
  const [isMonitoring, setIsMonitoring] = useState<boolean>(false);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastLocationRef = useRef<GPSLocationWithMetadata | null>(null);

  /**
   * Check if the provided location is mocked
   */
  const checkMockLocation = useCallback(async (
    location: GPSLocationWithMetadata | null
  ): Promise<boolean> => {
    if (!location) {
      return false;
    }

    try {
      // Check if location has mocked flag
      const isMock = location.mocked ?? false;
      setIsMockLocation(isMock);
      setLastCheck(Date.now());

      // Store for periodic checks
      lastLocationRef.current = location;

      // Report mock location as high severity fraud
      if (isMock && driverId) {
        await onFraudDetected({
          type: 'mock_location',
          severity: 'high',
          driverId,
          evidence: {
            location: {
              lat: location.latitude,
              lng: location.longitude,
              accuracy: location.accuracy,
              timestamp: location.timestamp,
            },
            deviceInfo: { mockLocationEnabled: true },
          },
        });

        // Pause route if active
        onRoutePaused?.('Mock location detected - disable mock location to continue route');
      }

      return isMock;
    } catch (error) {
      logger.error('Mock location check failed', undefined, error);
      return false;
    }
  }, [driverId, onFraudDetected, onRoutePaused]);

  /**
   * Start mock location monitoring
   */
  const startMonitoring = useCallback((): void => {
    if (isMonitoring) {
      logger.warn('Mock location monitoring already active');
      return;
    }

    setIsMonitoring(true);

    // Start interval checks
    intervalRef.current = setInterval(async () => {
      const location = lastLocationRef.current;
      if (location) {
        await checkMockLocation(location);
      }
    }, FRAUD_CONSTANTS.MOCK_LOCATION_CHECK_INTERVAL_MS);

    logger.info('Mock location monitoring started');
  }, [isMonitoring, checkMockLocation]);

  /**
   * Stop mock location monitoring
   */
  const stopMonitoring = useCallback((): void => {
    if (!isMonitoring) {
      return;
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setIsMonitoring(false);
    lastLocationRef.current = null;
    logger.info('Mock location monitoring stopped');
  }, [isMonitoring]);

  return {
    isMockLocation,
    lastCheck,
    isMonitoring,
    checkMockLocation,
    startMonitoring,
    stopMonitoring,
  };
}

export default useMockLocationMonitor;
