/**
 * NEXUS Fleet Management Platform
 *
 * Test Fixtures: GPS Logs
 *
 * Pre-defined GPS log entries for testing fraud detection, route tracking,
 * and telemetry analysis. Includes various fraud scenarios.
 *
 * @module convex/__tests__/fixtures/gpsLogs
 */

import type { Doc, Id } from '../../_generated/dataModel';

/**
 * Base timestamp for GPS logs (8:00 AM today)
 */
const baseTimestamp = Date.now() - 2 * 60 * 60 * 1000;

/**
 * Normal GPS log sequence
 * Driver following route normally in Metro Manila
 */
export const normalGPSLogs: Doc<'gps_logs'>[] = [
  {
    _id: 'gps_normal_001' as Id<'gps_logs'>,
    driverId: 'driver_test_001' as Id<'drivers'>,
    timestamp: baseTimestamp, // 8:00 AM
    coordinates: { lat: 14.5869, lng: 120.9698 }, // Manila Port Area
    accuracy: 8,
    speed: 0,
    heading: undefined,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 95,
  },
  {
    _id: 'gps_normal_002' as Id<'gps_logs'>,
    driverId: 'driver_test_001' as Id<'drivers'>,
    timestamp: baseTimestamp + 5 * 60 * 1000, // 8:05 AM
    coordinates: { lat: 14.5875, lng: 120.9720 }, // Moving north
    accuracy: 7,
    speed: 25, // 25 km/h
    heading: 15,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 94,
  },
  {
    _id: 'gps_normal_003' as Id<'gps_logs'>,
    driverId: 'driver_test_001' as Id<'drivers'>,
    timestamp: baseTimestamp + 10 * 60 * 1000, // 8:10 AM
    coordinates: { lat: 14.5890, lng: 120.9750 }, // Continuing
    accuracy: 6,
    speed: 30,
    heading: 20,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 93,
  },
  {
    _id: 'gps_normal_004' as Id<'gps_logs'>,
    driverId: 'driver_test_001' as Id<'drivers'>,
    timestamp: baseTimestamp + 15 * 60 * 1000, // 8:15 AM
    coordinates: { lat: 14.5905, lng: 120.9780 },
    accuracy: 8,
    speed: 28,
    heading: 25,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 92,
  },
  {
    _id: 'gps_normal_005' as Id<'gps_logs'>,
    driverId: 'driver_test_001' as Id<'drivers'>,
    timestamp: baseTimestamp + 20 * 60 * 1000, // 8:20 AM
    coordinates: { lat: 14.5920, lng: 120.9810 },
    accuracy: 7,
    speed: 0,
    heading: undefined,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 91,
  },
];

/**
 * Teleportation Fraud Scenario 1
 * Driver moves impossibly fast (from Manila to Baguio in 30 seconds)
 * Speed: ~250 km/h (impossible for Manila traffic)
 */
export const teleportationGPSLogs: Doc<'gps_logs'>[] = [
  {
    _id: 'gps_teleport_001' as Id<'gps_logs'>,
    driverId: 'driver_test_002' as Id<'drivers'>,
    timestamp: baseTimestamp, // 8:00 AM
    coordinates: { lat: 14.5869, lng: 120.9698 }, // Manila Port Area
    accuracy: 10,
    speed: 20,
    heading: 45,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 88,
  },
  {
    _id: 'gps_teleport_002' as Id<'gps_logs'>,
    driverId: 'driver_test_002' as Id<'drivers'>,
    timestamp: baseTimestamp + 30 * 1000, // 8:00:30 AM (30 seconds later!)
    coordinates: { lat: 16.4023, lng: 120.5960 }, // Baguio City (~250 km away!)
    accuracy: 12,
    speed: 0,
    heading: undefined,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 87,
  },
];

/**
 * Mock Location Fraud Scenario
 * Driver uses fake GPS app to spoof location
 * Detected by isMockLocation flag
 */
export const mockLocationGPSLogs: Doc<'gps_logs'>[] = [
  {
    _id: 'gps_mock_001' as Id<'gps_logs'>,
    driverId: 'driver_test_003' as Id<'drivers'>,
    timestamp: baseTimestamp,
    coordinates: { lat: 14.5547, lng: 121.0244 }, // Makati
    accuracy: 5,
    speed: 35,
    heading: 90,
    isMockLocation: true, // FLAGGED!
    isVPNDetected: false,
    batteryLevel: 82,
  },
  {
    _id: 'gps_mock_002' as Id<'gps_logs'>,
    driverId: 'driver_test_003' as Id<'drivers'>,
    timestamp: baseTimestamp + 2 * 60 * 1000, // 8:02 AM
    coordinates: { lat: 14.5550, lng: 121.0260 },
    accuracy: 6,
    speed: 38,
    heading: 85,
    isMockLocation: true, // FLAGGED!
    isVPNDetected: false,
    batteryLevel: 81,
  },
  {
    _id: 'gps_mock_003' as Id<'gps_logs'>,
    driverId: 'driver_test_003' as Id<'drivers'>,
    timestamp: baseTimestamp + 4 * 60 * 1000, // 8:04 AM
    coordinates: { lat: 14.5555, lng: 121.0280 },
    accuracy: 5,
    speed: 40,
    heading: 80,
    isMockLocation: true, // FLAGGED!
    isVPNDetected: false,
    batteryLevel: 80,
  },
  {
    _id: 'gps_mock_004' as Id<'gps_logs'>,
    driverId: 'driver_test_003' as Id<'drivers'>,
    timestamp: baseTimestamp + 6 * 60 * 1000, // 8:06 AM
    coordinates: { lat: 14.5560, lng: 121.0300 },
    accuracy: 7,
    speed: 35,
    heading: 75,
    isMockLocation: true, // FLAGGED!
    isVPNDetected: false,
    batteryLevel: 79,
  },
  {
    _id: 'gps_mock_005' as Id<'gps_logs'>,
    driverId: 'driver_test_003' as Id<'drivers'>,
    timestamp: baseTimestamp + 8 * 60 * 1000, // 8:08 AM
    coordinates: { lat: 14.5565, lng: 121.0320 },
    accuracy: 6,
    speed: 32,
    heading: 70,
    isMockLocation: true, // FLAGGED!
    isVPNDetected: false,
    batteryLevel: 78,
  },
];

/**
 * VPN Detection Fraud Scenario
 * Driver using VPN/proxy during route
 * Detected by isVPNDetected flag
 */
export const vpnGPSLogs: Doc<'gps_logs'>[] = [
  {
    _id: 'gps_vpn_001' as Id<'gps_logs'>,
    driverId: 'driver_test_004' as Id<'drivers'>,
    timestamp: baseTimestamp,
    coordinates: { lat: 14.5853, lng: 121.0574 }, // Ortigas
    accuracy: 9,
    speed: 22,
    heading: 180,
    isMockLocation: false,
    isVPNDetected: true, // FLAGGED!
    batteryLevel: 75,
  },
  {
    _id: 'gps_vpn_002' as Id<'gps_logs'>,
    driverId: 'driver_test_004' as Id<'drivers'>,
    timestamp: baseTimestamp + 3 * 60 * 1000, // 8:03 AM
    coordinates: { lat: 14.5840, lng: 121.0580 },
    accuracy: 8,
    speed: 25,
    heading: 185,
    isMockLocation: false,
    isVPNDetected: true, // FLAGGED!
    batteryLevel: 74,
  },
  {
    _id: 'gps_vpn_003' as Id<'gps_logs'>,
    driverId: 'driver_test_004' as Id<'drivers'>,
    timestamp: baseTimestamp + 6 * 60 * 1000, // 8:06 AM
    coordinates: { lat: 14.5825, lng: 121.0585 },
    accuracy: 10,
    speed: 28,
    heading: 190,
    isMockLocation: false,
    isVPNDetected: true, // FLAGGED!
    batteryLevel: 73,
  },
];

/**
 * GPS Gap Scenario
 * Unexplained time gap in GPS tracking (signal loss)
 * Gap of 15 minutes between entries
 */
export const gpsGapLogs: Doc<'gps_logs'>[] = [
  {
    _id: 'gps_gap_001' as Id<'gps_logs'>,
    driverId: 'driver_test_005' as Id<'drivers'>,
    timestamp: baseTimestamp,
    coordinates: { lat: 14.5995, lng: 120.9842 }, // Manila
    accuracy: 8,
    speed: 30,
    heading: 270,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 70,
  },
  {
    _id: 'gps_gap_002' as Id<'gps_logs'>,
    driverId: 'driver_test_005' as Id<'drivers'>,
    timestamp: baseTimestamp + 15 * 60 * 1000, // 8:15 AM (15 minute gap!)
    coordinates: { lat: 14.5764, lng: 121.0851 }, // Pasig (different location)
    accuracy: 12,
    speed: 0,
    heading: undefined,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 65,
  },
];

/**
 * Route Deviation Scenario
 * Driver deviates significantly from planned route
 * Actual GPS is 250+ meters from planned waypoints
 */
export const routeDeviationGPSLogs: Doc<'gps_logs'>[] = [
  {
    _id: 'gps_deviate_001' as Id<'gps_logs'>,
    driverId: 'driver_test_006' as Id<'drivers'>,
    timestamp: baseTimestamp,
    coordinates: { lat: 14.6760, lng: 121.0437 }, // Quezon City (planned)
    accuracy: 10,
    speed: 35,
    heading: 135,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 90,
  },
  {
    _id: 'gps_deviate_002' as Id<'gps_logs'>,
    driverId: 'driver_test_006' as Id<'drivers'>,
    timestamp: baseTimestamp + 5 * 60 * 1000, // 8:05 AM
    coordinates: { lat: 14.6710, lng: 121.0480 }, // Deviated ~400m east
    accuracy: 12,
    speed: 38,
    heading: 120,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 89,
  },
  {
    _id: 'gps_deviate_003' as Id<'gps_logs'>,
    driverId: 'driver_test_006' as Id<'drivers'>,
    timestamp: baseTimestamp + 10 * 60 * 1000, // 8:10 AM
    coordinates: { lat: 14.6660, lng: 121.0525 }, // Still deviated ~450m
    accuracy: 11,
    speed: 40,
    heading: 115,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 88,
  },
  {
    _id: 'gps_deviate_004' as Id<'gps_logs'>,
    driverId: 'driver_test_006' as Id<'drivers'>,
    timestamp: baseTimestamp + 15 * 60 * 1000, // 8:15 AM
    coordinates: { lat: 14.6615, lng: 121.0565 }, // ~380m from planned
    accuracy: 9,
    speed: 35,
    heading: 110,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 87,
  },
];

/**
 * Multiple Fraud Types Scenario
 * Driver exhibits multiple fraud indicators simultaneously
 * Mock location + VPN detected
 */
export const multipleFraudGPSLogs: Doc<'gps_logs'>[] = [
  {
    _id: 'gps_multi_001' as Id<'gps_logs'>,
    driverId: 'driver_test_007' as Id<'drivers'>,
    timestamp: baseTimestamp,
    coordinates: { lat: 14.6507, lng: 120.9664 }, // Caloocan
    accuracy: 50, // Very poor accuracy (suspicious)
    speed: 0,
    heading: undefined,
    isMockLocation: true, // FLAGGED!
    isVPNDetected: true, // FLAGGED!
    batteryLevel: 60,
  },
  {
    _id: 'gps_multi_002' as Id<'gps_logs'>,
    driverId: 'driver_test_007' as Id<'drivers'>,
    timestamp: baseTimestamp + 2 * 60 * 1000, // 8:02 AM
    coordinates: { lat: 14.6510, lng: 120.9680 },
    accuracy: 45,
    speed: 50, // Unusually high speed for traffic
    heading: 90,
    isMockLocation: true, // FLAGGED!
    isVPNDetected: true, // FLAGGED!
    batteryLevel: 59,
  },
  {
    _id: 'gps_multi_003' as Id<'gps_logs'>,
    driverId: 'driver_test_007' as Id<'drivers'>,
    timestamp: baseTimestamp + 4 * 60 * 1000, // 8:04 AM
    coordinates: { lat: 14.6520, lng: 120.9700 },
    accuracy: 48,
    speed: 55,
    heading: 85,
    isMockLocation: true, // FLAGGED!
    isVPNDetected: true, // FLAGGED!
    batteryLevel: 58,
  },
];

/**
 * High-speed Teleportation (Critical Fraud)
 * Driver teleports at extremely high speed (>500 km/h)
 * This is a CRITICAL severity fraud indicator
 */
export const criticalTeleportationGPSLogs: Doc<'gps_logs'>[] = [
  {
    _id: 'gps_critical_001' as Id<'gps_logs'>,
    driverId: 'driver_test_008' as Id<'drivers'>,
    timestamp: baseTimestamp,
    coordinates: { lat: 14.6091, lng: 120.9822 }, // Manila
    accuracy: 8,
    speed: 25,
    heading: 0,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 85,
  },
  {
    _id: 'gps_critical_002' as Id<'gps_logs'>,
    driverId: 'driver_test_008' as Id<'drivers'>,
    timestamp: baseTimestamp + 20 * 1000, // 20 seconds later
    coordinates: { lat: 15.1400, lng: 120.5900 }, // Tarlac (~120 km away in 20s!)
    accuracy: 10,
    speed: 0,
    heading: undefined,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 84,
  },
];

/**
 * All test GPS logs array
 */
export const allTestGPSLogs = [
  ...normalGPSLogs,
  ...teleportationGPSLogs,
  ...mockLocationGPSLogs,
  ...vpnGPSLogs,
  ...gpsGapLogs,
  ...routeDeviationGPSLogs,
  ...multipleFraudGPSLogs,
  ...criticalTeleportationGPSLogs,
];

/**
 * GPS logs by fraud type
 */
export const gpsLogsByFraudType = {
  normal: normalGPSLogs,
  teleportation: teleportationGPSLogs,
  mock_location: mockLocationGPSLogs,
  vpn: vpnGPSLogs,
  gps_gap: gpsGapLogs,
  deviation: routeDeviationGPSLogs,
  multiple: multipleFraudGPSLogs,
  critical: criticalTeleportationGPSLogs,
};

/**
 * GPS logs by driver
 */
export const gpsLogsByDriver: Record<string, Doc<'gps_logs'>[]> = {
  'driver_test_001': normalGPSLogs,
  'driver_test_002': teleportationGPSLogs,
  'driver_test_003': mockLocationGPSLogs,
  'driver_test_004': vpnGPSLogs,
  'driver_test_005': gpsGapLogs,
  'driver_test_006': routeDeviationGPSLogs,
  'driver_test_007': multipleFraudGPSLogs,
  'driver_test_008': criticalTeleportationGPSLogs,
};

/**
 * Get GPS logs by driver ID
 * @param driverId - The driver ID to filter by
 */
export function getGPSLogsByDriver(driverId: string): Doc<'gps_logs'>[] {
  return gpsLogsByDriver[driverId] || [];
}

/**
 * Get GPS logs with fraud indicators
 */
export function getFraudulentGPSLogs(): Doc<'gps_logs'>[] {
  return allTestGPSLogs.filter(
    (log) => log.isMockLocation || log.isVPNDetected
  );
}

/**
 * Get GPS logs for time range
 * @param startTime - Start timestamp in milliseconds
 * @param endTime - End timestamp in milliseconds
 */
export function getGPSLogsByTimeRange(startTime: number, endTime: number): Doc<'gps_logs'>[] {
  return allTestGPSLogs.filter(
    (log) => log.timestamp >= startTime && log.timestamp <= endTime
  );
}

/**
 * Calculate average speed from GPS logs
 * @param logs - GPS logs to analyze
 */
export function calculateAverageSpeed(logs: Doc<'gps_logs'>[]): number {
  const speedLogs = logs.filter((log) => log.speed !== undefined && log.speed !== null);
  if (speedLogs.length === 0) {return 0;}

  const totalSpeed = speedLogs.reduce((sum, log) => sum + (log.speed || 0), 0);
  return Math.round((totalSpeed / speedLogs.length) * 10) / 10;
}

/**
 * Detect potential teleportation in a sequence of GPS logs
 * Returns pairs of logs with impossible speed (>200 km/h)
 * @param logs - GPS logs to analyze
 * @param thresholdKmh - Speed threshold for teleportation (default: 200)
 */
export function detectTeleportationInLogs(
  logs: Doc<'gps_logs'>[],
  thresholdKmh: number = 200
): Array<{ from: Doc<'gps_logs'>; to: Doc<'gps_logs'>; speedKmh: number }> {
  const results: Array<{ from: Doc<'gps_logs'>; to: Doc<'gps_logs'>; speedKmh: number }> = [];

  // Sort by timestamp
  const sorted = [...logs].sort((a, b) => a.timestamp - b.timestamp);

  for (let i = 0; i < sorted.length - 1; i++) {
    const from = sorted[i];
    const to = sorted[i + 1];

    const timeDiff = (to.timestamp - from.timestamp) / 1000; // seconds

    // Skip if time difference is too small or too large
    if (timeDiff < 10 || timeDiff > 3600) {continue;}

    // Calculate distance (simplified haversine)
    const R = 6371; // Earth's radius in km
    const dLat = ((to.coordinates.lat - from.coordinates.lat) * Math.PI) / 180;
    const dLng = ((to.coordinates.lng - from.coordinates.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((from.coordinates.lat * Math.PI) / 180) *
        Math.cos((to.coordinates.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distanceKm = R * c;

    // Calculate speed
    const speedKmh = (distanceKm / timeDiff) * 3600;

    if (speedKmh > thresholdKmh) {
      results.push({ from, to, speedKmh: Math.round(speedKmh * 10) / 10 });
    }
  }

  return results;
}
