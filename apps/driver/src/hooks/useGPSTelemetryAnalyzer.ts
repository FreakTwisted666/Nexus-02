/**
 * NEXUS Driver App - GPS Telemetry Analyzer Hook
 *
 * Analyzes GPS telemetry for fraud detection anomalies:
 * - Teleportation detection (impossible speed > 200 km/h)
 * - GPS gap detection (> 5 minutes without updates)
 * - Poor GPS accuracy detection (> 100m threshold)
 *
 * @module src/hooks/useGPSTelemetryAnalyzer
 */

import { useCallback, useRef } from 'react';
import type { FraudAlert } from '../types/fraudTypes';
import type { GPSLocationWithMetadata } from '../types/fraudTypes';
import { FRAUD_CONSTANTS } from '../types/fraudTypes';
import { GPSService } from '../services/gpsService';

/**
 * Parameters for the useGPSTelemetryAnalyzer hook
 */
interface UseGPSTelemetryAnalyzerParams {
  /** Current driver ID */
  driverId: string | null;
  /** Callback to report fraud (from useFraudReporter) */
  onFraudDetected: (alert: Omit<FraudAlert, 'id' | 'timestamp' | 'reported'>) => Promise<void>;
  /** Callback when route should be paused due to fraud */
  onRoutePaused?: (reason: string) => void;
}

/**
 * Return type for useGPSTelemetryAnalyzer hook
 */
interface UseGPSTelemetryAnalyzerReturn {
  /** Analyze a GPS location for anomalies */
  analyzeLocation: (location: GPSLocationWithMetadata) => void;
  /** Reset tracking state */
  reset: () => void;
  /** Get the previous location for reference */
  getPreviousLocation: () => GPSLocationWithMetadata | null;
}

/**
 * GPS telemetry analyzer hook
 *
 * Analyzes GPS locations for fraud detection anomalies including:
 * - Teleportation (impossible speed)
 * - GPS gaps (missing data)
 * - Poor accuracy (low precision)
 *
 * @param params - Hook parameters
 * @returns GPS analyzer functions
 *
 * @example
 * ```typescript
 * const { analyzeLocation, reset } = useGPSTelemetryAnalyzer({
 *   driverId: 'driver_123',
 *   onFraudDetected: reportFraud,
 *   onRoutePaused: (reason) => logger.warn('Route paused', { reason })
 * });
 *
 * // Analyze each GPS update
 * useEffect(() => {
 *   const subscription = GPS.watchPosition((location) => {
 *     analyzeLocation(location);
 *   });
 *   return () => subscription.unsubscribe();
 * }, [analyzeLocation]);
 * ```
 */
export function useGPSTelemetryAnalyzer(
  params: UseGPSTelemetryAnalyzerParams
): UseGPSTelemetryAnalyzerReturn {
  const { driverId, onFraudDetected, onRoutePaused } = params;

  const previousLocationRef = useRef<GPSLocationWithMetadata | null>(null);
  const lastGPSTimestampRef = useRef<number | null>(null);

  /**
   * Analyze a GPS location for anomalies
   */
  const analyzeLocation = useCallback((location: GPSLocationWithMetadata): void => {
    if (!driverId) {
      return;
    }

    const currentTimestamp = Date.now();
    const locationWithMetadata: GPSLocationWithMetadata = {
      ...location,
      timestamp: location.timestamp || currentTimestamp,
    };

    // Check for GPS gap
    if (lastGPSTimestampRef.current) {
      const gap = currentTimestamp - lastGPSTimestampRef.current;
      if (gap > FRAUD_CONSTANTS.GPS_GAP_THRESHOLD_MS) {
        onFraudDetected({
          type: 'gps_gap',
          severity: 'medium',
          driverId,
          evidence: {
            gapDuration: gap,
            lastTimestamp: lastGPSTimestampRef.current,
            currentTimestamp,
            threshold: FRAUD_CONSTANTS.GPS_GAP_THRESHOLD_MS,
          },
        });
      }
    }

    // Check for GPS accuracy
    if (location.accuracy && location.accuracy > FRAUD_CONSTANTS.GPS_ACCURACY_THRESHOLD_M) {
      onFraudDetected({
        type: 'poor_accuracy',
        severity: 'low',
        driverId,
        evidence: {
          accuracy: location.accuracy,
          threshold: FRAUD_CONSTANTS.GPS_ACCURACY_THRESHOLD_M,
          location: {
            lat: location.latitude,
            lng: location.longitude,
          },
        },
      });
    }

    // Check for teleportation
    if (previousLocationRef.current) {
      const timeDiff = currentTimestamp - previousLocationRef.current.timestamp;
      const distance = GPSService.calculateDistance(
        previousLocationRef.current.latitude,
        previousLocationRef.current.longitude,
        location.latitude,
        location.longitude
      );

      if (timeDiff > 0) {
        const speedKmh = (distance / 1000) / (timeDiff / 3600000);

        if (speedKmh > FRAUD_CONSTANTS.TELEPORTATION_SPEED_THRESHOLD_KMH) {
          const evidence = `Speed ${speedKmh.toFixed(2)} km/h exceeds threshold ${FRAUD_CONSTANTS.TELEPORTATION_SPEED_THRESHOLD_KMH} km/h`;

          onFraudDetected({
            type: 'teleportation',
            severity: 'high',
            driverId,
            evidence: {
              previousLocation: {
                lat: previousLocationRef.current.latitude,
                lng: previousLocationRef.current.longitude,
                timestamp: previousLocationRef.current.timestamp,
              },
              newLocation: {
                lat: location.latitude,
                lng: location.longitude,
                timestamp: currentTimestamp,
              },
              distance,
              timeDiff,
              speedKmh,
              threshold: FRAUD_CONSTANTS.TELEPORTATION_SPEED_THRESHOLD_KMH,
              evidence,
            },
          });

          // Pause route on teleportation
          onRoutePaused?.(`Teleportation detected: ${speedKmh.toFixed(2)} km/h`);
        }
      }
    }

    // Update refs
    previousLocationRef.current = locationWithMetadata;
    lastGPSTimestampRef.current = currentTimestamp;
  }, [driverId, onFraudDetected, onRoutePaused]);

  /**
   * Reset tracking state
   */
  const reset = useCallback((): void => {
    previousLocationRef.current = null;
    lastGPSTimestampRef.current = null;
  }, []);

  /**
   * Get the previous location for reference
   */
  const getPreviousLocation = useCallback((): GPSLocationWithMetadata | null => {
    return previousLocationRef.current;
  }, []);

  return {
    analyzeLocation,
    reset,
    getPreviousLocation,
  };
}

export default useGPSTelemetryAnalyzer;
