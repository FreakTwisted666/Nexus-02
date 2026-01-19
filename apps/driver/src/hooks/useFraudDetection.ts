/**
 * NEXUS Driver App - Fraud Detection Hook (Refactored)
 *
 * Composed hook that provides comprehensive fraud detection by combining
 * four specialized hooks:
 * - useVPNMonitor - VPN/proxy detection
 * - useMockLocationMonitor - Mock location detection
 * - useGPSTelemetryAnalyzer - GPS telemetry analysis (teleportation, gaps, accuracy)
 * - useFraudReporter - Exception reporting to Convex
 *
 * This is a COMPOSED hook that orchestrates the four focused hooks together
 * for backward compatibility and ease of use.
 *
 * @module src/hooks/useFraudDetection
 */

import { useState, useEffect, useCallback } from 'react';
import type { GPSLocation } from '../types';
import type { FraudAlert, SecurityStatus, GPSLocationWithMetadata } from '../types/fraudTypes';
import { useFraudReporter } from './useFraudReporter';
import { useVPNMonitor } from './useVPNMonitor';
import { useMockLocationMonitor } from './useMockLocationMonitor';
import { useGPSTelemetryAnalyzer } from './useGPSTelemetryAnalyzer';
import { createLogger } from '../utils/logger';

const logger = createLogger({ context: 'useFraudDetection' });

/**
 * Hook return type (maintains backward compatibility)
 */
interface UseFraudDetectionReturn {
  // State
  isVPNActive: boolean;
  isMockLocation: boolean;
  fraudDetected: number;
  lastCheck: number | null;
  securityStatus: SecurityStatus;
  alerts: FraudAlert[];
  isMonitoring: boolean;

  // Actions
  startMonitoring: (driverId: string) => Promise<void>;
  stopMonitoring: () => Promise<void>;
  checkVPN: () => Promise<boolean>;
  checkMockLocation: (location: GPSLocation | null) => Promise<boolean>;
  reportFraud: (alert: Omit<FraudAlert, 'id' | 'timestamp' | 'reported'>) => Promise<void>;
  clearAlerts: () => void;
  pauseRouteForFraud: (reason: string) => void;
}

/**
 * Refactored fraud detection hook
 *
 * Composed from four specialized hooks for better separation of concerns
 * and maintainability. Maintains full backward compatibility with the
 * original useFraudDetection interface.
 *
 * @param convexClient - Convex client instance for mutations
 * @param onRoutePaused - Callback when route is paused due to fraud
 * @returns Fraud detection state and control functions
 *
 * @example
 * ```typescript
 * const {
 *   isVPNActive,
 *   isMockLocation,
 *   securityStatus,
 *   startMonitoring,
 *   stopMonitoring
 * } = useFraudDetection(convex, handleRoutePaused);
 *
 * // Start monitoring when route begins
 * useEffect(() => {
 *   if (routeActive) {
 *     startMonitoring(driverId);
 *   }
 *   return () => stopMonitoring();
 * }, [routeActive]);
 * ```
 */
export function useFraudDetection(
  convexClient: any,
  onRoutePaused?: (reason: string) => void
): UseFraudDetectionReturn {
  // State
  const [driverId, setDriverId] = useState<string | null>(null);
  const [lastCheck, setLastCheck] = useState<number | null>(null);
  const [securityStatus, setSecurityStatus] = useState<SecurityStatus>('secure');
  const [isMonitoring, setIsMonitoring] = useState<boolean>(false);

  // Route pause callback ref to avoid stale closures
  const onRoutePausedRef = useCallback((reason: string) => {
    onRoutePaused?.(reason);
  }, [onRoutePaused]);

  // Initialize fraud reporter (handles exception reporting to Convex)
  const { alerts, fraudCount, reportFraud, clearAlerts } = useFraudReporter({
    convexClient,
    onFraudReported: () => {
      // Update last check time when fraud is reported
      setLastCheck(Date.now());
    },
  });

  // Initialize VPN monitor
  const {
    isVPNActive,
    isMonitoring: isVPNMonitoring,
    checkVPN,
    startMonitoring: startVPNMonitoring,
    stopMonitoring: stopVPNMonitoring,
  } = useVPNMonitor({
    driverId,
    onFraudDetected: reportFraud,
    onRoutePaused: onRoutePausedRef,
  });

  // Initialize mock location monitor
  const {
    isMockLocation,
    isMonitoring: isMockLocationMonitoring,
    checkMockLocation,
    startMonitoring: startMockLocationMonitoring,
    stopMonitoring: stopMockLocationMonitoring,
  } = useMockLocationMonitor({
    driverId,
    onFraudDetected: reportFraud,
    onRoutePaused: onRoutePausedRef,
  });

  // Initialize GPS telemetry analyzer
  const {
    analyzeLocation,
    reset: resetGPSAnalyzer,
    getPreviousLocation,
  } = useGPSTelemetryAnalyzer({
    driverId,
    onFraudDetected: reportFraud,
    onRoutePaused: onRoutePausedRef,
  });

  /**
   * Update security status based on all fraud detection sources
   */
  useEffect(() => {
    const hasCritical = isVPNActive || alerts.some((a) => a.severity === 'critical');
    const hasWarning = isMockLocation || alerts.some((a) => a.severity === 'high');

    if (hasCritical) {
      setSecurityStatus('critical');
    } else if (hasWarning) {
      setSecurityStatus('warning');
    } else {
      setSecurityStatus('secure');
    }
  }, [isVPNActive, isMockLocation, alerts]);

  /**
   * Analyze GPS telemetry for anomalies (called by GPS tracking hook)
   */
  const analyzeGPSTelemetry = useCallback((location: GPSLocation): void => {
    const locationWithMetadata: GPSLocationWithMetadata = {
      latitude: location.latitude,
      longitude: location.longitude,
      accuracy: location.accuracy,
      timestamp: Date.now(),
    };
    analyzeLocation(locationWithMetadata);
  }, [analyzeLocation]);

  /**
   * Start all fraud monitoring
   */
  const startMonitoring = useCallback(async (newDriverId: string): Promise<void> => {
    if (isMonitoring) {
      logger.warn('Monitoring already active');
      return;
    }

    setDriverId(newDriverId);
    setIsMonitoring(true);

    // Start VPN monitoring
    startVPNMonitoring();

    // Start mock location monitoring
    startMockLocationMonitoring();

    logger.info('Fraud monitoring started', { driverId: newDriverId });
  }, [isMonitoring, startVPNMonitoring, startMockLocationMonitoring]);

  /**
   * Stop all fraud monitoring
   */
  const stopMonitoring = useCallback(async (): Promise<void> => {
    if (!isMonitoring) {
      return;
    }

    // Stop VPN monitoring
    stopVPNMonitoring();

    // Stop mock location monitoring
    stopMockLocationMonitoring();

    // Reset GPS analyzer
    resetGPSAnalyzer();

    // Reset state
    setDriverId(null);
    setIsMonitoring(false);

    logger.info('Fraud monitoring stopped');
  }, [isMonitoring, stopVPNMonitoring, stopMockLocationMonitoring, resetGPSAnalyzer]);

  /**
   * Pause route due to fraud detection
   */
  const pauseRouteForFraud = useCallback((reason: string): void => {
    logger.warn('Route paused due to fraud', { reason });
    onRoutePausedRef(reason);
  }, [onRoutePausedRef]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMonitoring();
    };
  }, [stopMonitoring]);

  return {
    // State
    isVPNActive,
    isMockLocation,
    fraudDetected: fraudCount,
    lastCheck,
    securityStatus,
    alerts,
    isMonitoring,

    // Actions
    startMonitoring,
    stopMonitoring,
    checkVPN,
    checkMockLocation,
    reportFraud,
    clearAlerts,
    pauseRouteForFraud,
  };
}

export default useFraudDetection;
