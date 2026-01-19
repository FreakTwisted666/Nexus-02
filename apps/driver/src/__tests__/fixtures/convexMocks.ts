/**
 * Shared Mock Fixtures for Driver App Tests
 *
 * This file provides reusable mock data and functions for Convex operations,
 * GPS tracking, and offline storage specific to the Driver app.
 */

import { vi } from 'vitest';

// ============================================================================
// Mock Data Types
// ============================================================================

export interface MockRoute {
  _id: string;
  driverId: string;
  status: 'planned' | 'active' | 'paused' | 'completed';
  shipments: Array<{
    shipmentId: string;
    sequence: number;
    status: 'pending' | 'in_progress' | 'completed' | 'failed';
    customer: {
      name: string;
      address: string;
      phone?: string;
    };
    delivery: {
      lat: number;
      lng: number;
      address: string;
      instructions?: string;
    };
    packageDetails: {
      parcels: number;
      weight: number;
      description?: string;
    };
    estimatedArrival: number;
    actualArrival?: number;
  }>;
  currentStopIndex: number;
  startedAt?: number;
  completedAt?: number;
  createdAt: number;
}

export interface MockGPSLog {
  _id: string;
  driverId: string;
  routeId?: string;
  location: {
    lat: number;
    lng: number;
    accuracy: number;
    altitude?: number;
    speed?: number;
    heading?: number;
  };
  timestamp: number;
  isMockLocation: boolean;
  isVPNDetected: boolean;
  batteryLevel?: number;
}

export interface MockPODData {
  shipmentId: string;
  routeId: string;
  photo: {
    uri: string;
    timestamp: number;
    location?: {
      lat: number;
      lng: number;
    };
  };
  signature: {
    data: string; // base64
    timestamp: number;
  };
  metadata: {
    submittedOffline: boolean;
    queuedAt?: number;
    syncedAt?: number;
  };
}

export interface MockVehicleChecklist {
  _id: string;
  driverId: string;
  date: string;
  checks: Array<{
    category: 'brakes' | 'lights' | 'tires' | 'fluids' | 'documents';
    item: string;
    status: 'pass' | 'fail' | 'na';
    notes?: string;
  }>;
  overallStatus: 'pass' | 'fail';
  submittedAt: number;
}

// ============================================================================
// Mock Data Fixtures
// ============================================================================

/**
 * Default route mock data for driver
 */
export const mockDriverRoute: MockRoute = {
  _id: 'route_driver_001',
  driverId: 'driver_001',
  status: 'active',
  shipments: [
    {
      shipmentId: 'ship_001',
      sequence: 1,
      status: 'pending',
      customer: {
        name: 'Juan Dela Cruz',
        address: '123 Rizal Avenue, Manila',
        phone: '+639171234567',
      },
      delivery: {
        lat: 14.6095,
        lng: 120.9942,
        address: '123 Rizal Avenue, Manila',
        instructions: 'Leave at gate if no response',
      },
      packageDetails: {
        parcels: 2,
        weight: 5.2,
        description: 'Electronics',
      },
      estimatedArrival: Date.now() + 1800000,
    },
    {
      shipmentId: 'ship_002',
      sequence: 2,
      status: 'pending',
      customer: {
        name: 'Maria Santos',
        address: '456 Mabini Street, Pasay',
      },
      delivery: {
        lat: 14.5378,
        lng: 121.0017,
        address: '456 Mabini Street, Pasay',
      },
      packageDetails: {
        parcels: 1,
        weight: 2.1,
      },
      estimatedArrival: Date.now() + 3600000,
    },
    {
      shipmentId: 'ship_003',
      sequence: 3,
      status: 'pending',
      customer: {
        name: 'Carlos Reyes',
        address: '789 Bonifacio Ave, Taguig',
      },
      delivery: {
        lat: 14.5176,
        lng: 121.0517,
        address: '789 Bonifacio Ave, Taguig',
      },
      packageDetails: {
        parcels: 3,
        weight: 8.5,
      },
      estimatedArrival: Date.now() + 5400000,
    },
  ],
  currentStopIndex: 0,
  startedAt: Date.now() - 600000,
  createdAt: Date.now() - 600000,
};

/**
 * Mock GPS log data
 */
export const mockGPSLogs: MockGPSLog[] = [
  {
    _id: 'gps_001',
    driverId: 'driver_001',
    routeId: 'route_driver_001',
    location: {
      lat: 14.5995,
      lng: 120.9842,
      accuracy: 10,
      speed: 0,
      heading: 0,
    },
    timestamp: Date.now(),
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 85,
  },
  {
    _id: 'gps_002',
    driverId: 'driver_001',
    routeId: 'route_driver_001',
    location: {
      lat: 14.6005,
      lng: 120.9852,
      accuracy: 12,
      speed: 25,
      heading: 45,
    },
    timestamp: Date.now() + 30000,
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 84,
  },
];

/**
 * Mock POD data
 */
export const mockPODData: MockPODData = {
  shipmentId: 'ship_001',
  routeId: 'route_driver_001',
  photo: {
    uri: 'file:///data/user/0/com.nexus.driver/files/pod_ship_001.jpg',
    timestamp: Date.now(),
    location: {
      lat: 14.6095,
      lng: 120.9942,
    },
  },
  signature: {
    data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    timestamp: Date.now(),
  },
  metadata: {
    submittedOffline: false,
    syncedAt: Date.now(),
  },
};

/**
 * Mock vehicle checklist
 */
export const mockVehicleChecklist: MockVehicleChecklist = {
  _id: 'check_001',
  driverId: 'driver_001',
  date: new Date().toISOString().split('T')[0],
  checks: [
    { category: 'brakes', item: 'Front brakes', status: 'pass' },
    { category: 'brakes', item: 'Rear brakes', status: 'pass' },
    { category: 'lights', item: 'Headlights', status: 'pass' },
    { category: 'lights', item: 'Turn signals', status: 'pass' },
    { category: 'lights', item: 'Brake lights', status: 'pass' },
    { category: 'tires', item: 'Tire pressure', status: 'pass' },
    { category: 'tires', item: 'Tire condition', status: 'pass' },
    { category: 'fluids', item: 'Engine oil', status: 'pass' },
    { category: 'fluids', item: 'Brake fluid', status: 'pass' },
    { category: 'fluids', item: 'Coolant', status: 'pass' },
    { category: 'documents', item: 'Registration', status: 'pass' },
    { category: 'documents', item: 'Insurance', status: 'pass' },
  ],
  overallStatus: 'pass',
  submittedAt: Date.now() - 3600000,
};

/**
 * Mock delivery history
 */
export const mockDeliveryHistory = [
  {
    _id: 'delivery_001',
    shipmentId: 'ship_010',
    date: Date.now() - 86400000, // Yesterday
    customer: 'Juan Dela Cruz',
    address: '123 Rizal Avenue, Manila',
    status: 'delivered',
    parcels: 2,
    earnings: 150,
  },
  {
    _id: 'delivery_002',
    shipmentId: 'ship_011',
    date: Date.now() - 172800000, // 2 days ago
    customer: 'Maria Santos',
    address: '456 Mabini Street, Pasay',
    status: 'delivered',
    parcels: 1,
    earnings: 100,
  },
  {
    _id: 'delivery_003',
    shipmentId: 'ship_012',
    date: Date.now() - 259200000, // 3 days ago
    customer: 'Carlos Reyes',
    address: '789 Bonifacio Ave, Taguig',
    status: 'failed',
    parcels: 3,
    earnings: 0,
    failureReason: 'Customer not available',
  },
];

// ============================================================================
// Mock Functions
// ============================================================================

/**
 * Mock useQuery hook
 */
export const mockUseConvexQuery = vi.fn(() => ({
  data: [],
  isLoading: false,
  error: undefined,
}));

/**
 * Mock useMutation hook
 */
export const mockUseConvexMutation = vi.fn(() => vi.fn());

/**
 * Setup function to initialize Convex mocks
 */
export function setupConvexMocks() {
  vi.mock('convex/react', () => ({
    useQuery: () => mockUseConvexQuery(),
    useMutation: () => mockUseConvexMutation(),
  }));

  return {
    mockUseConvexQuery,
    mockUseConvexMutation,
  };
}

/**
 * Mock GPS location permission
 */
export function mockLocationPermission(granted: boolean = true) {
  vi.mock('expo-location', () => ({
    requestForegroundPermissionsAsync: vi.fn(() =>
      Promise.resolve({ status: granted ? 'granted' : 'denied' })
    ),
    getCurrentPositionAsync: vi.fn(() =>
      Promise.resolve({
        coords: {
          latitude: 14.5995,
          longitude: 120.9842,
          altitude: null,
          accuracy: 10,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
        },
        timestamp: Date.now(),
      })
    ),
    watchPositionAsync: vi.fn(() => Promise.resolve({ remove: vi.fn() })),
    hasServicesEnabledAsync: vi.fn(() => Promise.resolve(true)),
    isBackgroundLocationAvailableAsync: vi.fn(() => Promise.resolve(true)),
  }));
}

/**
 * Mock network state
 */
export function mockNetworkState(connected: boolean = true) {
  vi.mock('expo-network', () => ({
    getNetworkStateAsync: vi.fn(() =>
      Promise.resolve({
        isInternetReachable: connected,
        type: connected ? 'wifi' : 'none',
        isConnected: connected,
      })
    ),
  }));
}

/**
 * Mock AsyncStorage
 */
export function mockAsyncStorage() {
  const mockStorage = new Map<string, string>();

  vi.mock('@react-native-async-storage/async-storage', () => ({
    setItem: vi.fn((key: string, value: string) => {
      mockStorage.set(key, value);
      return Promise.resolve();
    }),
    getItem: vi.fn((key: string) => {
      return Promise.resolve(mockStorage.get(key) || null);
    }),
    removeItem: vi.fn((key: string) => {
      mockStorage.delete(key);
      return Promise.resolve();
    }),
    clear: vi.fn(() => {
      mockStorage.clear();
      return Promise.resolve();
    }),
    getAllKeys: vi.fn(() => {
      return Promise.resolve(Array.from(mockStorage.keys()));
    }),
    multiGet: vi.fn((keys: string[]) => {
      return Promise.resolve(
        keys.map((key) => [key, mockStorage.get(key) || null])
      );
    }),
  }));

  return mockStorage;
}

// ============================================================================
// Factory Functions
// ============================================================================

/**
 * Create a mock route with custom properties
 */
export function createMockRoute(overrides: Partial<MockRoute> = {}): MockRoute {
  return {
    _id: `route_${Date.now()}`,
    driverId: 'driver_001',
    status: 'planned',
    shipments: [],
    currentStopIndex: 0,
    createdAt: Date.now(),
    ...overrides,
  };
}

/**
 * Create a mock GPS log with custom properties
 */
export function createMockGPSLog(
  overrides: Partial<MockGPSLog> = {}
): MockGPSLog {
  return {
    _id: `gps_${Date.now()}`,
    driverId: 'driver_001',
    location: {
      lat: 14.5995,
      lng: 120.9842,
      accuracy: 10,
    },
    timestamp: Date.now(),
    isMockLocation: false,
    isVPNDetected: false,
    ...overrides,
  };
}

/**
 * Create mock POD data with custom properties
 */
export function createMockPODData(
  overrides: Partial<MockPODData> = {}
): MockPODData {
  return {
    shipmentId: 'ship_001',
    routeId: 'route_001',
    photo: {
      uri: 'file:///mock/pod.jpg',
      timestamp: Date.now(),
    },
    signature: {
      data: 'data:image/png;base64,mock',
      timestamp: Date.now(),
    },
    metadata: {
      submittedOffline: false,
    },
    ...overrides,
  };
}

// ============================================================================
// Mock Fraud Detection Scenarios
// ============================================================================

/**
 * Mock teleportation fraud detection result
 */
export const mockTeleportationFraud = {
  isFraudulent: true,
  fraudType: 'teleportation',
  confidence: 0.95,
  evidence: {
    prevLocation: { lat: 14.5995, lng: 120.9842, timestamp: Date.now() - 30000 },
    currLocation: { lat: 14.6500, lng: 121.0000, timestamp: Date.now() },
    distance: 5000, // meters
    timeDiff: 30, // seconds
    speed: 600, // km/h - impossible!
  },
  recommendation: 'Block route and alert manager',
};

/**
 * Mock VPN detection result
 */
export const mockVPNDetection = {
  isDetected: true,
  vpnType: 'proxy',
  confidence: 0.88,
  timestamp: Date.now(),
  recommendation: 'Block route start until VPN is disabled',
};

/**
 * Mock location spoofing detection
 */
export const mockMockLocationDetection = {
  isMockLocation: true,
  confidence: 1.0,
  evidence: {
    isFromMockProvider: true,
    timestamp: Date.now(),
  },
  recommendation: 'Pause route and alert manager immediately',
};

// ============================================================================
// Mock Geofence Data
// ============================================================================

/**
 * Mock geofence for delivery location
 */
export const mockDeliveryGeofence = {
  shipmentId: 'ship_001',
  center: {
    lat: 14.6095,
    lng: 120.9942,
  },
  radius: 100, // meters
  allowedAccuracy: 50, // meters
};

/**
 * Mock geofence violation
 */
export const mockGeofenceViolation = {
  shipmentId: 'ship_001',
  type: 'outside_geofence',
  severity: 'high',
  distanceFromCenter: 250, // meters
  allowedRadius: 100,
  actualLocation: {
    lat: 14.6120,
    lng: 120.9970,
  },
  timestamp: Date.now(),
  recommendation: 'Require photo confirmation of delivery location',
};

// ============================================================================
// Helper Functions for Tests
// ============================================================================

/**
 * Simulate GPS movement over time
 */
export function simulateGPSMovement(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
  steps: number = 10,
  intervalMs: number = 1000
): MockGPSLog[] {
  const logs: MockGPSLog[] = [];
  const latStep = (endLat - startLat) / steps;
  const lngStep = (endLng - startLng) / steps;

  for (let i = 0; i <= steps; i++) {
    logs.push({
      _id: `gps_move_${i}`,
      driverId: 'driver_001',
      location: {
        lat: startLat + latStep * i,
        lng: startLng + lngStep * i,
        accuracy: 10,
        speed: 25,
        heading: 45,
      },
      timestamp: Date.now() + intervalMs * i,
      isMockLocation: false,
      isVPNDetected: false,
    });
  }

  return logs;
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Check if location is within geofence
 */
export function isWithinGeofence(
  location: { lat: number; lng: number },
  center: { lat: number; lng: number },
  radius: number
): boolean {
  const distance = calculateDistance(
    location.lat,
    location.lng,
    center.lat,
    center.lng
  );
  return distance <= radius;
}
