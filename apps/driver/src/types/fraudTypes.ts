/**
 * NEXUS Driver App - Fraud Detection Type Definitions
 *
 * Shared types for fraud detection hooks and services.
 * These types are used across:
 * - useVPNMonitor
 * - useMockLocationMonitor
 * - useGPSTelemetryAnalyzer
 * - useFraudReporter
 * - useFraudDetection (composed hook)
 *
 * @module src/types/fraudTypes
 */

/**
 * Fraud detection alert types
 */
export type FraudType = 'vpn_detected' | 'mock_location' | 'teleportation' | 'gps_gap' | 'poor_accuracy';

/**
 * Severity levels for fraud alerts
 */
export type FraudSeverity = 'low' | 'medium' | 'high' | 'critical';

/**
 * Security status levels for the driver app
 */
export type SecurityStatus = 'secure' | 'warning' | 'critical';

/**
 * Fraud alert data structure
 */
export interface FraudAlert {
  id: string;
  type: FraudType;
  severity: FraudSeverity;
  driverId: string;
  timestamp: number;
  evidence: Record<string, unknown>;
  reported: boolean;
}

/**
 * VPN information structure
 */
export interface VPNInfo {
  isActive: boolean;
  type?: string;
  serverLocation?: string;
  tunnelType?: string;
  detectedAt: number;
}

/**
 * GPS location with fraud detection metadata
 */
export interface GPSLocationWithMetadata {
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  mocked?: boolean;
  timestamp: number;
}

/**
 * Fraud detection constants
 */
export const FRAUD_CONSTANTS = {
  /** Check VPN every 60 seconds */
  VPN_CHECK_INTERVAL_MS: 60000,
  /** Check mock location every 30 seconds */
  MOCK_LOCATION_CHECK_INTERVAL_MS: 30000,
  /** 5 minutes - GPS gap threshold */
  GPS_GAP_THRESHOLD_MS: 300000,
  /** km/h - impossible speed threshold for teleportation */
  TELEPORTATION_SPEED_THRESHOLD_KMH: 200,
  /** meters - poor GPS accuracy threshold */
  GPS_ACCURACY_THRESHOLD_M: 100,
} as const;

/**
 * Result of a fraud detection check
 */
export interface FraudCheckResult {
  detected: boolean;
  type?: FraudType;
  severity?: FraudSeverity;
  evidence?: Record<string, unknown>;
  timestamp: number;
}
