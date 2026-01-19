/**
 * Shared Mock Fixtures for Manager App Tests
 *
 * This file provides reusable mock data and functions for Convex operations.
 * Using these fixtures ensures consistent test data and reduces duplication.
 */

import { vi } from 'vitest';

// ============================================================================
// Mock Data Types
// ============================================================================

export interface MockShipment {
  _id: string;
  status: 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'failed';
  customer: {
    name: string;
    address: string;
    phone?: string;
  };
  pickup: {
    lat: number;
    lng: number;
    address: string;
  };
  delivery: {
    lat: number;
    lng: number;
    address: string;
  };
  packageDetails: {
    weight: number;
    volume: number;
    parcels: number;
    description?: string;
  };
  priority: 'low' | 'normal' | 'high' | 'urgent';
  estimatedDelivery?: number;
  actualDelivery?: number;
  assignedDriverId?: string;
  routeId?: string;
  podData?: {
    photoUrl?: string;
    signature?: string;
    timestamp?: number;
    geolocation?: { lat: number; lng: number };
  };
  createdAt: number;
  updatedAt: number;
}

export interface MockDriver {
  _id: string;
  name: string;
  status: 'active' | 'inactive' | 'on_route' | 'offline';
  vehiclePlate: string;
  vehicleType: 'motorcycle' | 'van' | 'truck';
  currentLocation?: {
    lat: number;
    lng: number;
    timestamp: number;
  };
  performance: {
    completionRate: number;
    avgDeliveryTime: number;
    fraudIncidents: number;
    totalDeliveries: number;
  };
  capacity: {
    maxWeight: number;
    maxVolume: number;
    maxParcels: number;
  };
  currentRouteId?: string;
}

export interface MockRoute {
  _id: string;
  driverId: string;
  driverName: string;
  vehiclePlate: string;
  status: 'planned' | 'in_progress' | 'completed' | 'failed';
  stops: Array<{
    shipmentId: string;
    sequence: number;
    status: 'pending' | 'completed' | 'failed';
    estimatedArrival: number;
    actualArrival?: number;
  }>;
  plannedDistance: number;
  plannedDuration: number;
  actualDistance?: number;
  actualDuration?: number;
  startedAt?: number;
  completedAt?: number;
  createdAt: number;
}

export interface MockException {
  _id: string;
  type: 'fraud' | 'geofence' | 'delay' | 'system';
  severity: 'low' | 'medium' | 'high' | 'critical';
  driverId?: string;
  shipmentId?: string;
  routeId?: string;
  description: string;
  confidence?: number;
  evidence?: Record<string, unknown>;
  resolved: boolean;
  resolvedAt?: number;
  createdAt: number;
}

// ============================================================================
// Mock Data Fixtures
// ============================================================================

/**
 * Default shipment mock data
 */
export const mockShipments: MockShipment[] = [
  {
    _id: 'ship_001',
    status: 'pending',
    customer: {
      name: 'Juan Dela Cruz',
      address: '123 Rizal Avenue, Manila',
      phone: '+639171234567',
    },
    pickup: {
      lat: 14.5995,
      lng: 120.9842,
      address: 'Warehouse A, Makati',
    },
    delivery: {
      lat: 14.6095,
      lng: 120.9942,
      address: '123 Rizal Avenue, Manila',
    },
    packageDetails: {
      weight: 5.2,
      volume: 0.1,
      parcels: 2,
      description: 'Electronics - Fragile',
    },
    priority: 'normal',
    estimatedDelivery: Date.now() + 3600000,
    createdAt: Date.now() - 1800000,
    updatedAt: Date.now() - 1800000,
  },
  {
    _id: 'ship_002',
    status: 'assigned',
    customer: {
      name: 'Maria Santos',
      address: '456 Mabini Street, Pasay',
    },
    pickup: {
      lat: 14.5995,
      lng: 120.9842,
      address: 'Warehouse A, Makati',
    },
    delivery: {
      lat: 14.5378,
      lng: 121.0017,
      address: '456 Mabini Street, Pasay',
    },
    packageDetails: {
      weight: 2.1,
      volume: 0.05,
      parcels: 1,
    },
    priority: 'high',
    estimatedDelivery: Date.now() + 1800000,
    assignedDriverId: 'driver_001',
    routeId: 'route_001',
    createdAt: Date.now() - 3600000,
    updatedAt: Date.now() - 1800000,
  },
  {
    _id: 'ship_003',
    status: 'delivered',
    customer: {
      name: 'Carlos Reyes',
      address: '789 Bonifacio Ave, Taguig',
    },
    pickup: {
      lat: 14.5995,
      lng: 120.9842,
      address: 'Warehouse A, Makati',
    },
    delivery: {
      lat: 14.5176,
      lng: 121.0517,
      address: '789 Bonifacio Ave, Taguig',
    },
    packageDetails: {
      weight: 8.5,
      volume: 0.2,
      parcels: 3,
    },
    priority: 'low',
    estimatedDelivery: Date.now() - 7200000,
    actualDelivery: Date.now() - 3600000,
    assignedDriverId: 'driver_002',
    routeId: 'route_002',
    podData: {
      photoUrl: 'https://example.com/pod/ship_003.jpg',
      signature: 'data:image/png;base64,iVBORw0KG...',
      timestamp: Date.now() - 3600000,
      geolocation: { lat: 14.5176, lng: 121.0517 },
    },
    createdAt: Date.now() - 10800000,
    updatedAt: Date.now() - 3600000,
  },
];

/**
 * Default driver mock data
 */
export const mockDrivers: MockDriver[] = [
  {
    _id: 'driver_001',
    name: 'Juan Dela Cruz',
    status: 'on_route',
    vehiclePlate: 'ABC-123',
    vehicleType: 'motorcycle',
    currentLocation: {
      lat: 14.5995,
      lng: 120.9842,
      timestamp: Date.now(),
    },
    performance: {
      completionRate: 0.95,
      avgDeliveryTime: 25,
      fraudIncidents: 0,
      totalDeliveries: 450,
    },
    capacity: {
      maxWeight: 20,
      maxVolume: 0.5,
      maxParcels: 10,
    },
    currentRouteId: 'route_001',
  },
  {
    _id: 'driver_002',
    name: 'Maria Santos',
    status: 'active',
    vehiclePlate: 'DEF-456',
    vehicleType: 'van',
    currentLocation: {
      lat: 14.6095,
      lng: 120.9942,
      timestamp: Date.now(),
    },
    performance: {
      completionRate: 0.88,
      avgDeliveryTime: 32,
      fraudIncidents: 1,
      totalDeliveries: 320,
    },
    capacity: {
      maxWeight: 100,
      maxVolume: 2.0,
      maxParcels: 50,
    },
  },
  {
    _id: 'driver_003',
    name: 'Carlos Reyes',
    status: 'inactive',
    vehiclePlate: 'GHI-789',
    vehicleType: 'truck',
    performance: {
      completionRate: 0.92,
      avgDeliveryTime: 28,
      fraudIncidents: 0,
      totalDeliveries: 280,
    },
    capacity: {
      maxWeight: 500,
      maxVolume: 10.0,
      maxParcels: 200,
    },
  },
];

/**
 * Default route mock data
 */
export const mockRoutes: MockRoute[] = [
  {
    _id: 'route_001',
    driverId: 'driver_001',
    driverName: 'Juan Dela Cruz',
    vehiclePlate: 'ABC-123',
    status: 'in_progress',
    stops: [
      {
        shipmentId: 'ship_002',
        sequence: 1,
        status: 'pending',
        estimatedArrival: Date.now() + 1800000,
      },
      {
        shipmentId: 'ship_004',
        sequence: 2,
        status: 'pending',
        estimatedArrival: Date.now() + 3600000,
      },
    ],
    plannedDistance: 15.5,
    plannedDuration: 45,
    startedAt: Date.now() - 600000,
    createdAt: Date.now() - 600000,
  },
  {
    _id: 'route_002',
    driverId: 'driver_002',
    driverName: 'Maria Santos',
    vehiclePlate: 'DEF-456',
    status: 'completed',
    stops: [
      {
        shipmentId: 'ship_003',
        sequence: 1,
        status: 'completed',
        estimatedArrival: Date.now() - 7200000,
        actualArrival: Date.now() - 3600000,
      },
    ],
    plannedDistance: 8.2,
    plannedDuration: 30,
    actualDistance: 8.5,
    actualDuration: 32,
    startedAt: Date.now() - 7200000,
    completedAt: Date.now() - 3600000,
    createdAt: Date.now() - 7200000,
  },
];

/**
 * Default exception mock data
 */
export const mockExceptions: MockException[] = [
  {
    _id: 'exc_001',
    type: 'fraud',
    severity: 'critical',
    driverId: 'driver_001',
    routeId: 'route_001',
    description: 'GPS teleportation detected: moved 5km in 30 seconds',
    confidence: 0.95,
    evidence: {
      prevLocation: { lat: 14.5995, lng: 120.9842 },
      currLocation: { lat: 14.6500, lng: 121.0000 },
      timeDiff: 30,
      distance: 5000,
      speed: 600,
    },
    resolved: false,
    createdAt: Date.now() - 300000,
  },
  {
    _id: 'exc_002',
    type: 'geofence',
    severity: 'high',
    driverId: 'driver_002',
    shipmentId: 'ship_003',
    description: 'POD captured 250m from delivery location',
    confidence: 0.88,
    evidence: {
      deliveryLocation: { lat: 14.5176, lng: 121.0517 },
      podLocation: { lat: 14.5150, lng: 121.0540 },
      distance: 250,
    },
    resolved: true,
    resolvedAt: Date.now() - 600000,
    createdAt: Date.now() - 900000,
  },
  {
    _id: 'exc_003',
    type: 'delay',
    severity: 'medium',
    routeId: 'route_001',
    description: 'Route delayed by 25 minutes due to traffic',
    resolved: false,
    createdAt: Date.now() - 1200000,
  },
];

// ============================================================================
// Mock KPI Data
// ============================================================================

export const mockKPIData = {
  activeDrivers: {
    count: 8,
    total: 10,
    onTimePercent: 85,
  },
  pendingShipments: {
    count: 12,
    urgent: 3,
  },
  todayDeliveries: {
    completed: 45,
    total: 50,
  },
  fraudAlerts: {
    count: 2,
    critical: 1,
  },
};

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
 * Call this in test files or in setup.ts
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
 * Create a mock shipment with custom properties
 */
export function createMockShipment(overrides: Partial<MockShipment> = {}): MockShipment {
  return {
    _id: `ship_${Date.now()}`,
    status: 'pending',
    customer: {
      name: 'Test Customer',
      address: '123 Test Street',
    },
    pickup: {
      lat: 14.5995,
      lng: 120.9842,
      address: 'Test Pickup Location',
    },
    delivery: {
      lat: 14.6095,
      lng: 120.9942,
      address: 'Test Delivery Location',
    },
    packageDetails: {
      weight: 5.0,
      volume: 0.1,
      parcels: 1,
    },
    priority: 'normal',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

/**
 * Create a mock driver with custom properties
 */
export function createMockDriver(overrides: Partial<MockDriver> = {}): MockDriver {
  return {
    _id: `driver_${Date.now()}`,
    name: 'Test Driver',
    status: 'active',
    vehiclePlate: 'TEST-123',
    vehicleType: 'motorcycle',
    performance: {
      completionRate: 0.9,
      avgDeliveryTime: 30,
      fraudIncidents: 0,
      totalDeliveries: 100,
    },
    capacity: {
      maxWeight: 20,
      maxVolume: 0.5,
      maxParcels: 10,
    },
    ...overrides,
  };
}

/**
 * Create a mock exception with custom properties
 */
export function createMockException(
  overrides: Partial<MockException> = {}
): MockException {
  return {
    _id: `exc_${Date.now()}`,
    type: 'fraud',
    severity: 'high',
    description: 'Test exception',
    resolved: false,
    createdAt: Date.now(),
    ...overrides,
  };
}

// ============================================================================
// Mock API Responses
// ============================================================================

/**
 * Mock auto-dispatch AI response
 */
export const mockAutoDispatchResponse = {
  recommendations: [
    {
      shipmentId: 'ship_001',
      driverId: 'driver_001',
      driverName: 'Juan Dela Cruz',
      confidence: 0.92,
      reasoning: 'Driver is nearby and has capacity for 2 parcels',
      estimatedCompletion: Date.now() + 1800000,
      route: {
        distance: 5.2,
        duration: 18,
        trafficDelay: 2,
      },
    },
    {
      shipmentId: 'ship_002',
      driverId: 'driver_002',
      driverName: 'Maria Santos',
      confidence: 0.88,
      reasoning: 'High completion rate and suitable vehicle type',
      estimatedCompletion: Date.now() + 2400000,
      route: {
        distance: 8.5,
        duration: 25,
        trafficDelay: 3,
      },
    },
    {
      shipmentId: 'ship_003',
      driverId: 'driver_001',
      driverName: 'Juan Dela Cruz',
      confidence: 0.85,
      reasoning: 'Can combine with existing route for efficiency',
      estimatedCompletion: Date.now() + 3600000,
      route: {
        distance: 12.3,
        duration: 35,
        trafficDelay: 5,
      },
    },
  ],
  alternativeOptions: [
    {
      scenario: 'Wait for driver_003 to become available',
      tradeoffs: '15-minute delay but higher completion rate',
    },
  ],
  reasoning: 'Optimized for minimum delivery time while maintaining 90%+ driver completion rates',
  tokensUsed: { input: 150, output: 200, total: 350 },
};

/**
 * Mock fraud detection response
 */
export const mockFraudDetectionResponse = {
  isFraudulent: true,
  fraudType: 'teleportation',
  confidence: 0.95,
  evidence: {
    prevLocation: { lat: 14.5995, lng: 120.9842, timestamp: Date.now() - 30000 },
    currLocation: { lat: 14.6500, lng: 121.0000, timestamp: Date.now() },
    distance: 5000,
    timeDiff: 30,
    speed: 600,
  },
  recommendation: 'Block route start and alert manager immediately',
};
