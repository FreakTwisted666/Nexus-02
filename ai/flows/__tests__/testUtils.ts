/**
 * NEXUS Fleet Management Platform
 *
 * Shared Test Utilities for AI Flow Tests
 *
 * Provides common mock data, factories, and helpers for testing
 * Genkit AI flows to avoid code duplication across test files.
 *
 * @module ai/flows/__tests__/testUtils
 */

import { vi } from 'vitest';

/**
 * Mock shipment data factory
 */
export const createMockShipment = (overrides?: Partial<any>) => ({
  _id: 'ship_001',
  priority: 'urgent',
  pickup: {
    address: '123 Main St, Manila',
    coordinates: { lat: 14.5995, lng: 120.9842 },
    timeWindow: { start: Date.now(), end: Date.now() + 7200000 },
  },
  delivery: {
    address: '456 Oak Ave, Makati',
    coordinates: { lat: 14.5547, lng: 121.0244 },
    timeWindow: { start: Date.now() + 3600000, end: Date.now() + 10800000 },
    instructions: 'Leave at gate',
  },
  package: {
    weight: 5.2,
    dimensions: { l: 30, w: 20, h: 15 },
    description: 'Electronics package',
  },
  createdAt: Date.now() - 3600000,
  updatedAt: Date.now() - 3600000,
  ...overrides,
});

/**
 * Mock driver data factory
 */
export const createMockDriver = (overrides?: Partial<any>) => ({
  _id: 'driver_001',
  name: 'Juan Dela Cruz',
  status: 'active',
  currentLocation: {
    lat: 14.5950,
    lng: 120.9900,
    timestamp: Date.now(),
    accuracy: 10.5,
  },
  assignedVehicle: {
    type: 'motorcycle',
    capacity: {
      weight: 20,
      volume: 0.1,
      parcels: 5,
    },
  },
  performanceMetrics: {
    completionRate: 0.95,
    avgDeliveryTime: 35,
    fraudIncidents: 0,
  },
  ...overrides,
});

/**
 * Mock GPS log data factory
 */
export const createMockGPSLog = (overrides?: Partial<any>) => ({
  _id: 'gps_001',
  driverId: 'driver_001',
  timestamp: Date.now() - 60000,
  coordinates: { lat: 14.5995, lng: 120.9842 },
  accuracy: 10.5,
  speed: 25.3,
  bearing: 180,
  isMockLocation: false,
  isVPNDetected: false,
  altitude: 50.2,
  ...overrides,
});

/**
 * Creates multiple mock GPS logs with time progression
 */
export const createMockGPSLogSequence = (
  driverId: string,
  count: number,
  startFromTime?: number,
  intervalMs: number = 30000
) => {
  const logs = [];
  const baseTime = startFromTime || Date.now();

  for (let i = 0; i < count; i++) {
    logs.push(createMockGPSLog({
      _id: `gps_${String(i).padStart(3, '0')}`,
      driverId,
      timestamp: baseTime - (count - i) * intervalMs,
      coordinates: {
        lat: 14.5995 + i * 0.001,
        lng: 120.9842 + i * 0.001,
      },
    }));
  }

  return logs;
};

/**
 * Creates teleportation GPS logs (impossible speed)
 */
export const createTeleportationGPSLogs = (driverId: string = 'driver_001') => {
  const baseTime = Date.now();
  return [
    createMockGPSLog({
      _id: 'gps_001',
      driverId,
      timestamp: baseTime - 60000,
      coordinates: { lat: 14.5995, lng: 120.9842 },
      speed: 25.3,
    }),
    createMockGPSLog({
      _id: 'gps_002',
      driverId,
      timestamp: baseTime - 30000,
      coordinates: { lat: 15.0995, lng: 121.0842 },
      speed: null,
      bearing: null,
    }),
  ];
};

/**
 * Creates mock location GPS logs
 */
export const createMockLocationGPSLogs = (driverId: string = 'driver_001') => {
  return [
    createMockGPSLog({
      _id: 'gps_001',
      driverId,
      isMockLocation: true,
    }),
    createMockGPSLog({
      _id: 'gps_002',
      driverId,
      timestamp: Date.now() - 30000,
      coordinates: { lat: 14.5996, lng: 120.9843 },
      isMockLocation: true,
    }),
  ];
};

/**
 * Creates VPN detection GPS logs
 */
export const createVPNGPSLogs = (driverId: string = 'driver_001') => {
  return [
    createMockGPSLog({
      _id: 'gps_001',
      driverId,
      isVPNDetected: true,
    }),
    createMockGPSLog({
      _id: 'gps_002',
      driverId,
      timestamp: Date.now() - 30000,
      coordinates: { lat: 14.5996, lng: 120.9843 },
      isVPNDetected: true,
    }),
  ];
};

/**
 * Mock flow context factory
 */
export const createMockFlowContext = () => {
  const ctx: any = {
    runQuery: vi.fn(),
    runMutation: vi.fn(),
    traceId: 'test-trace-123',
    userId: 'test-user-456',
  };

  // Genkit-style tool runner. In these unit tests, `ai.defineTool(...)` is
  // mocked to return the underlying handler, so running a tool means invoking
  // the handler with `(args, ctx)`.
  ctx.runTool = vi.fn(async (toolOrName: unknown, args: unknown) => {
    if (typeof toolOrName === 'function') {
      return await (toolOrName as any)(args, ctx);
    }

    // Some flows may call runTool by string name; keep behavior explicit so
    // tests can stub `runTool` per-call when needed.
    throw new Error(`Unsupported tool reference: ${String(toolOrName)}`);
  });

  return ctx;
};

/**
 * Mock vehicle data factory
 */
export const createMockVehicle = (overrides?: Partial<any>) => ({
  _id: 'veh_001',
  type: 'motorcycle',
  plateNumber: 'ABC123',
  capacity: {
    weight: 20,
    volume: 0.1,
    parcels: 5,
  },
  status: 'active',
  mileage: 15000,
  lastServiceDate: Date.now() - 30 * 24 * 60 * 60 * 1000,
  lastServiceMileage: 14000,
  nextServiceDue: Date.now() + 15 * 24 * 60 * 60 * 1000,
  assignedDriverId: 'driver_001',
  companyId: 'comp_abc123',
  ...overrides,
});

/**
 * Mock route data factory
 */
export const createMockRoute = (overrides?: Partial<any>) => ({
  _id: 'route_001',
  driverId: 'driver_001',
  status: 'in_progress',
  plannedRoute: [
    { lat: 14.5995, lng: 120.9842, order: 0 },
    { lat: 14.6045, lng: 120.9892, order: 1 },
    { lat: 14.5547, lng: 121.0244, order: 2 },
  ],
  createdAt: Date.now() - 3600000,
  completedAt: null,
  ...overrides,
});

/**
 * Mock knowledge document factory
 */
export const createMockKnowledgeDoc = (overrides?: Partial<any>) => ({
  _id: 'doc_001',
  title: 'Test Document',
  category: 'maintenance',
  content: 'Test content for knowledge base',
  metadata: {
    source: 'test',
    vehicleType: 'all',
    lastUpdated: Date.now(),
  },
  _score: 0.85,
  ...overrides,
});

/**
 * Mock exception data factory
 */
export const createMockException = (overrides?: Partial<any>) => ({
  _id: 'exc_001',
  type: 'fraud_suspected',
  severity: 'high',
  description: 'Test exception',
  aiConfidence: 0.9,
  status: 'open',
  companyId: 'comp_abc123',
  driverId: 'driver_001',
  metadata: {},
  createdAt: Date.now(),
  ...overrides,
});

/**
 * Pre-configured mock data sets
 */
export const mockData = {
  shipments: {
    urgent: createMockShipment({ _id: 'ship_urgent', priority: 'urgent' }),
    high: createMockShipment({ _id: 'ship_high', priority: 'high' }),
    medium: createMockShipment({ _id: 'ship_medium', priority: 'medium' }),
    low: createMockShipment({ _id: 'ship_low', priority: 'low' }),
    heavy: createMockShipment({
      _id: 'ship_heavy',
      package: { weight: 1500, description: 'Heavy equipment' },
    }),
  },

  drivers: {
    motorcycle: createMockDriver({
      _id: 'driver_motorcycle',
      name: 'Juan Dela Cruz',
      assignedVehicle: {
        type: 'motorcycle',
        capacity: { weight: 20, volume: 0.1, parcels: 5 },
      },
    }),
    van: createMockDriver({
      _id: 'driver_van',
      name: 'Maria Santos',
      assignedVehicle: {
        type: 'van',
        capacity: { weight: 500, volume: 5, parcels: 50 },
      },
      performanceMetrics: { completionRate: 0.88, avgDeliveryTime: 42, fraudIncidents: 1 },
    }),
    truck: createMockDriver({
      _id: 'driver_truck',
      name: 'Pedro Reyes',
      status: 'on_route',
      assignedVehicle: {
        type: 'truck',
        capacity: { weight: 2000, volume: 15, parcels: 200 },
      },
      performanceMetrics: { completionRate: 0.92, avgDeliveryTime: 38, fraudIncidents: 0 },
    }),
  },

  companies: {
    abc123: {
      _id: 'comp_abc123',
      name: 'Test Company',
      preferredModel: 'gemini-2.0-flash-exp',
      monthlyBudget: 50,
      aiConfig: {
        enableAutoDispatch: true,
        enableFraudDetection: true,
      },
    },
  },
};

/**
 * Test helpers
 */
export const testHelpers = {
  /**
   * Waits for async operations to complete
   */
  wait: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),

  /**
   * Creates a mock that resolves with a value
   */
  mockResolved: <T>(value: T) => vi.fn().mockResolvedValue(value),

  /**
   * Creates a mock that rejects with an error
   */
  mockRejected: (error: Error) => vi.fn().mockRejectedValue(error),

  /**
   * Generates a unique test ID
   */
  generateTestId: (prefix: string = 'test') =>
    `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,

  /**
   * Asserts that a mock was called with specific parameters
   */
  assertCalledWith: (
    mock: ReturnType<typeof vi.fn>,
    ...args: any[]
  ) => {
    expect(mock).toHaveBeenCalledWith(...args);
  },
};
