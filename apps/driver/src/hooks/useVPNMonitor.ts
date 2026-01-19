/**
 * NEXUS Driver App - VPN Monitor Hook
 *
 * Monitors VPN/proxy detection on the device to prevent location spoofing.
 * This hook is responsible for:
 * - Checking VPN status on interval (every 60 seconds)
 * - Reporting VPN detection as critical fraud
 * - Triggering route pause on VPN detection
 *
 * @module src/hooks/useVPNMonitor
 */

import { useState, useCallback, useRef } from 'react';
import { VPNDetector } from '../services/vpnDetector';
import type { FraudAlert } from '../types/fraudTypes';
import type { VPNInfo } from '../types/fraudTypes';
import { FRAUD_CONSTANTS } from '../types/fraudTypes';
import { createLogger } from '../utils/logger';

const logger = createLogger({ context: 'useVPNMonitor' });

/**
 * Parameters for the useVPNMonitor hook
 */
interface UseVPNMonitorParams {
  /** Current driver ID */
  driverId: string | null;
  /** Callback to report fraud (from useFraudReporter) */
  onFraudDetected: (alert: Omit<FraudAlert, 'id' | 'timestamp' | 'reported'>) => Promise<void>;
  /** Callback when route should be paused due to fraud */
  onRoutePaused?: (reason: string) => void;
}

/**
 * Return type for useVPNMonitor hook
 */
interface UseVPNMonitorReturn {
  /** Whether VPN is currently active */
  isVPNActive: boolean;
  /** Timestamp of last check */
  lastCheck: number | null;
  /** Whether monitoring is active */
  isMonitoring: boolean;
  /** Manually trigger a VPN check */
  checkVPN: () => Promise<boolean>;
  /** Start VPN monitoring */
  startMonitoring: () => void;
  /** Stop VPN monitoring */
  stopMonitoring: () => void;
}

/**
 * VPN monitor hook
 *
 * Monitors VPN/proxy status and reports detection as critical fraud.
 *
 * @param params - Hook parameters
 * @returns VPN monitor state and control functions
 *
 * @example
 * ```typescript
 * const { isVPNActive, checkVPN, startMonitoring, stopMonitoring } = useVPNMonitor({
 *   driverId: 'driver_123',
 *   onFraudDetected: reportFraud,
 *   onRoutePaused: (reason) => logger.warn('Route paused', { reason })
 * });
 *
 * // Start monitoring
 * startMonitoring();
 *
 * // Check on demand
 * await checkVPN();
 * ```
 */
export function useVPNMonitor(params: UseVPNMonitorParams): UseVPNMonitorReturn {
  const { driverId, onFraudDetected, onRoutePaused } = params;

  const [isVPNActive, setIsVPNActive] = useState<boolean>(false);
  const [lastCheck, setLastCheck] = useState<number | null>(null);
  const [isMonitoring, setIsMonitoring] = useState<boolean>(false);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Check if VPN is currently active
   */
  const checkVPN = useCallback(async (): Promise<boolean> => {
    try {
      const isVPN = await VPNDetector.isVPNActive();
      setIsVPNActive(isVPN);
      setLastCheck(Date.now());

      // Report VPN detection as critical fraud
      if (isVPN && driverId) {
        const vpnInfo: VPNInfo = {
          isActive: true,
          detectedAt: Date.now(),
        };

        await onFraudDetected({
          type: 'vpn_detected',
          severity: 'critical',
          driverId,
          evidence: { vpnInfo },
        });

        // Pause route if active
        onRoutePaused?.('VPN detected - disable VPN to continue route');
      }

      return isVPN;
    } catch (error) {
      logger.error('VPN check failed', undefined, error);
      return false;
    }
  }, [driverId, onFraudDetected, onRoutePaused]);

  /**
   * Start VPN monitoring
   */
  const startMonitoring = useCallback((): void => {
    if (isMonitoring) {
      logger.warn('VPN monitoring already active');
      return;
    }

    setIsMonitoring(true);

    // Initial check
    checkVPN();

    // Start interval checks
    intervalRef.current = setInterval(async () => {
      await checkVPN();
    }, FRAUD_CONSTANTS.VPN_CHECK_INTERVAL_MS);

    logger.info('VPN monitoring started');
  }, [isMonitoring, checkVPN]);

  /**
   * Stop VPN monitoring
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
    logger.info('VPN monitoring stopped');
  }, [isMonitoring]);

  return {
    isVPNActive,
    lastCheck,
    isMonitoring,
    checkVPN,
    startMonitoring,
    stopMonitoring,
  };
}

export default useVPNMonitor;
