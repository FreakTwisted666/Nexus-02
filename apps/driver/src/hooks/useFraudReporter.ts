/**
 * NEXUS Driver App - Fraud Reporter Hook
 *
 * Handles exception reporting to Convex backend when fraud is detected.
 * This hook is responsible for:
 * - Mapping fraud alerts to Convex exceptions
 * - Calling Convex mutations to create exception records
 * - Managing local alert state
 *
 * @module src/hooks/useFraudReporter
 */

import { useState, useCallback } from 'react';
import type { FraudAlert, FraudType, FraudSeverity } from '../types/fraudTypes';
import { createLogger } from '../utils/logger';

const logger = createLogger({ context: 'useFraudReporter' });

/**
 * Parameters for the useFraudReporter hook
 */
interface UseFraudReporterParams {
  /** Convex client instance for mutations */
  convexClient: any;
  /** Optional callback after fraud is reported */
  onFraudReported?: (alert: FraudAlert) => void;
}

/**
 * Return type for useFraudReporter hook
 */
interface UseFraudReporterReturn {
  /** All fraud alerts (local state) */
  alerts: FraudAlert[];
  /** Total number of fraud alerts detected */
  fraudCount: number;
  /** Report a fraud alert to Convex and update local state */
  reportFraud: (alert: Omit<FraudAlert, 'id' | 'timestamp' | 'reported'>) => Promise<void>;
  /** Clear all fraud alerts from local state */
  clearAlerts: () => void;
}

/**
 * Maps fraud type to Convex exception type
 */
const EXCEPTION_TYPE_MAP: Record<FraudType, string> = {
  vpn_detected: 'vpn_detected',
  mock_location: 'mock_location',
  teleportation: 'teleportation',
  gps_gap: 'gps_gap',
  poor_accuracy: 'poor_accuracy',
};

/**
 * Maps fraud severity to Convex exception severity
 */
const SEVERITY_MAP: Record<FraudSeverity, string> = {
  low: 'low',
  medium: 'medium',
  high: 'high',
  critical: 'critical',
};

/**
 * Get human-readable fraud description
 */
function getFraudDescription(type: FraudType, evidence: Record<string, unknown>): string {
  switch (type) {
    case 'vpn_detected':
      return 'VPN or proxy detected on driver device';
    case 'mock_location':
      return 'Mock location setting enabled on device';
    case 'teleportation':
      return `GPS teleportation detected: ${evidence.evidence || 'Impossible movement detected'}`;
    case 'gps_gap':
      return `GPS data gap detected: ${evidence.gapDuration}ms without location updates`;
    case 'poor_accuracy':
      return `Poor GPS accuracy: ${evidence.accuracy}m (threshold: 100m)`;
    default:
      return 'Fraud detected';
  }
}

/**
 * Fraud reporter hook
 *
 * Handles reporting fraud alerts to Convex backend and maintaining local alert state.
 *
 * @param params - Hook parameters including Convex client
 * @returns Fraud reporter state and functions
 *
 * @example
 * ```typescript
 * const { alerts, reportFraud, clearAlerts } = useFraudReporter({
 *   convexClient,
 *   onFraudReported: (alert) => logger.info('Reported', { type: alert.type })
 * });
 *
 * await reportFraud({
 *   type: 'vpn_detected',
 *   severity: 'critical',
 *   driverId: 'driver_123',
 *   evidence: { vpnInfo: { isActive: true, detectedAt: Date.now() } }
 * });
 * ```
 */
export function useFraudReporter(params: UseFraudReporterParams): UseFraudReporterReturn {
  const { convexClient, onFraudReported } = params;
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);

  /**
   * Report a fraud alert to Convex backend
   */
  const reportFraud = useCallback(async (
    alertData: Omit<FraudAlert, 'id' | 'timestamp' | 'reported'>
  ): Promise<void> => {
    if (!convexClient) {
      logger.error('Convex client not available');
      return;
    }

    try {
      const timestamp = Date.now();
      const alert: FraudAlert = {
        ...alertData,
        id: `fraud_${timestamp}_${Math.random().toString(36).substring(2, 11)}`,
        timestamp,
        reported: false,
      };

      // Create exception in Convex
      await convexClient.mutation('exceptions:create', {
        type: EXCEPTION_TYPE_MAP[alert.type],
        severity: SEVERITY_MAP[alert.severity],
        description: getFraudDescription(alert.type, alert.evidence),
        aiConfidence: alert.type === 'teleportation' ? 0.95 : 1.0,
        metadata: {
          ...alert.evidence,
          driverId: alert.driverId,
          detectedAt: timestamp,
        },
      });

      // Update local state
      setAlerts((prev) => [alert, ...prev]);

      // Trigger callback
      onFraudReported?.(alert);

      logger.info('Fraud reported', { type: alert.type, severity: alert.severity });
    } catch (error) {
      logger.error('Failed to report fraud', undefined, error);
      throw error;
    }
  }, [convexClient, onFraudReported]);

  /**
   * Clear all fraud alerts from local state
   */
  const clearAlerts = useCallback((): void => {
    setAlerts([]);
  }, []);

  return {
    alerts,
    fraudCount: alerts.length,
    reportFraud,
    clearAlerts,
  };
}

export default useFraudReporter;
