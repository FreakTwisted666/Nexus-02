/**
 * NEXUS Fleet Management Platform
 *
 * Test Helpers and Factories
 *
 * Provides reusable test utilities for unit and integration testing of Convex functions.
 * All functions use proper TypeScript types (no `any`).
 *
 * @module convex/__tests__/testHelpers
 */

import { vi } from 'vitest';

import type { Doc, Id } from '../_generated/dataModel';

// Type for Vitest mock function with generic support for runQuery/runMutation
type MockFunction = (...args: unknown[]) => unknown;
type GenericMockFunction = <T>(name: string, args: Record<string, unknown>) => Promise<T>;

/**
 * Mock query/mutation context for testing Convex functions
 * Provides spy functions for runQuery, runMutation, and auth
 *
 * Generic methods preserve return types when called with type parameter:
 * - runQuery<T>(query, args) -> Promise<T>
 * - runMutation<T>(mutation, args) -> Promise<T>
 * - db.get<T>(id) -> Promise<null | T>
 */
export interface MockConvexContext {
  runQuery: <T>(name: string, args: Record<string, unknown>) => Promise<T>;
  runMutation: <T>(name: string, args: Record<string, unknown>) => Promise<T>;
  auth: {
    getUserIdentity: () => Promise<null | {
      subject: string;
      tokenIdentifier?: string;
      name?: string;
      email?: string;
    }>;
    getToken?: () => Promise<string | null>;
  };
  db: {
    get: <T>(id: string) => Promise<null | T>;
    query: (table: string) => {
      withIndex: (
        indexName: string,
        callback: (queryBuilder: unknown) => unknown
      ) => {
        collect: <T>() => Promise<T[]>;
        first: <T>() => Promise<null | T>;
        unique: <T>() => Promise<null | T>;
        take: (n: number) => { collect: <T>() => Promise<T[]> };
      };
    };
    insert: <T>(table: string, data: T) => Promise<string>;
    patch: (id: string, patches: Record<string, unknown>) => Promise<void>;
    replace: (id: string, doc: Record<string, unknown>) => Promise<void>;
    delete: (id: string) => Promise<void>;
  };
  scheduler?: {
    runAfter: (delayMs: number, mutation: string, args: Record<string, unknown>) => Promise<void>;
    cancel: (id: string) => Promise<void>;
  };
  storage?: {
    getUrl: (storageId: string) => Promise<string | null>;
    store: (blob: Blob, name: string) => Promise<string>;
    delete: (storageId: string) => Promise<void>;
    getMetadata: (storageId: string) => Promise<null | {
      size: number;
      uploaded: number;
      contentType?: string;
    }>;
  };
}

/**
 * Creates a mock Convex context for testing queries and mutations
 * Optionally pre-populate with mock data
 */
export function mockConvexContext(overrides: Partial<MockConvexContext> = {}): MockConvexContext {
  const defaultContext: MockConvexContext = {
    runQuery: vi.fn() as <T>(name: string, args: Record<string, unknown>) => Promise<T>,
    runMutation: vi.fn() as <T>(name: string, args: Record<string, unknown>) => Promise<T>,
    auth: {
      getUserIdentity: vi.fn().mockResolvedValue({
        subject: 'test_user_id',
        tokenIdentifier: 'test_token',
        name: 'Test User',
        email: 'test@example.com',
      }),
      getToken: vi.fn().mockResolvedValue('mock_jwt_token'),
    },
    db: {
      get: vi.fn() as <T>(id: string) => Promise<null | T>,
      query: vi.fn() as (table: string) => unknown,
      insert: vi.fn() as <T>(table: string, data: T) => Promise<string>,
      patch: vi.fn() as (id: string, patches: Record<string, unknown>) => Promise<void>,
      replace: vi.fn() as (id: string, doc: Record<string, unknown>) => Promise<void>,
      delete: vi.fn() as (id: string) => Promise<void>,
    },
    scheduler: {
      runAfter: vi.fn() as (delayMs: number, mutation: string, args: Record<string, unknown>) => Promise<void>,
      cancel: vi.fn() as (id: string) => Promise<void>,
    },
    storage: {
      getUrl: vi.fn().mockResolvedValue(new URL('https://example.com/file.pdf')) as unknown as (storageId: string) => Promise<string | null>,
      store: vi.fn() as (blob: Blob, name: string) => Promise<string>,
      delete: vi.fn() as (storageId: string) => Promise<void>,
      getMetadata: vi.fn() as (storageId: string) => Promise<null | { size: number; uploaded: number; contentType?: string }>,
    },
  };

  return { ...defaultContext, ...overrides };
}

// ===== TEST DATA FACTORIES =====

/**
 * Default coordinates (Metro Manila)
 */
export const DEFAULT_COORDINATES = {
  lat: 14.6091,
  lng: 120.9822,
} as const;

/**
 * Default time window (tomorrow, 9 AM - 5 PM)
 * Uses tomorrow to ensure time windows are always in the future for tests
 */
export function getDefaultTimeWindow(): { start: number; end: number } {
  const now = Date.now();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1); // Add 1 day
  tomorrow.setHours(9, 0, 0, 0); // 9 AM

  const start = tomorrow.getTime();
  const end = start + 8 * 60 * 60 * 1000; // +8 hours = 5 PM

  return { start, end };
}

/**
 * Factory function to create a test company
 * @param overrides - Optional properties to override defaults
 */
export function createTestCompany(overrides: Partial<Doc<'companies'>> = {}): Doc<'companies'> {
  const defaultTimeWindow = getDefaultTimeWindow();

  return {
    _id: 'comp_test_company' as Id<'companies'>,
    name: 'Test Fleet Company',
    address: '123 Test Street, Manila, Philippines',
    subscriptionTier: 'pro',
    aiConfig: {
      preferredModel: 'gemini-2.0-flash',
      monthlyBudget: 100,
      bringOwnKey: false,
      customApiKey: undefined,
    },
    ...overrides,
  };
}

/**
 * Factory function to create a test driver
 * @param overrides - Optional properties to override defaults
 */
export function createTestDriver(overrides: Partial<Doc<'drivers'>> = {}): Doc<'drivers'> {
  const companyId = overrides.companyId || ('comp_test_company' as Id<'companies'>);

  return {
    _id: 'driver_test_driver' as Id<'drivers'>,
    companyId,
    userId: 'user_test_clerk_id',
    name: 'Juan Dela Cruz',
    phone: '+639123456789',
    licenseNumber: 'LIC-12345678',
    licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000, // 1 year from now
    assignedVehicleId: undefined,
    status: 'active',
    currentLocation: {
      lat: DEFAULT_COORDINATES.lat,
      lng: DEFAULT_COORDINATES.lng,
      timestamp: Date.now(),
      accuracy: 10,
    },
    performanceMetrics: {
      completionRate: 0.95,
      avgDeliveryTime: 1800, // 30 minutes in seconds
      fraudIncidents: 0,
    },
    ...overrides,
  };
}

/**
 * Factory function to create a test driver with GPS location
 * @param location - GPS coordinates for the driver
 * @param overrides - Optional properties to override defaults
 */
export function createTestDriverWithGPS(
  location: { lat: number; lng: number },
  overrides: Partial<Doc<'drivers'>> = {}
): Doc<'drivers'> {
  return createTestDriver({
    currentLocation: {
      lat: location.lat,
      lng: location.lng,
      timestamp: Date.now(),
      accuracy: 10,
    },
    ...overrides,
  });
}

/**
 * Factory function to create a test customer
 * @param overrides - Optional properties to override defaults
 */
export function createTestCustomer(overrides: Partial<Doc<'customers'>> = {}): Doc<'customers'> {
  const companyId = overrides.companyId || ('comp_test_company' as Id<'companies'>);

  return {
    _id: 'customer_test_customer' as Id<'customers'>,
    companyId,
    name: 'Maria Santos',
    phone: '+639987654321',
    defaultAddress: {
      street: '456 Delivery Ave, Makati, Philippines',
      city: 'Makati',
      coordinates: {
        lat: 14.5547,
        lng: 121.0244,
      },
    },
    ...overrides,
  };
}

/**
 * Factory function to create a test shipment
 * @param overrides - Optional properties to override defaults
 */
export function createTestShipment(overrides: Partial<Doc<'shipments'>> = {}): Doc<'shipments'> {
  const companyId = overrides.companyId || ('comp_test_company' as Id<'companies'>);
  const customerId = overrides.customerId || ('customer_test_customer' as Id<'customers'>);
  const defaultTimeWindow = getDefaultTimeWindow();

  return {
    _id: 'ship_test_shipment' as Id<'shipments'>,
    companyId,
    customerId,
    driverId: undefined,
    status: 'pending',
    priority: 'normal',
    pickup: {
      address: 'Warehouse A, Port Area, Manila',
      coordinates: { lat: 14.5869, lng: 120.9698 },
      timeWindow: defaultTimeWindow,
    },
    delivery: {
      address: '789 Commerce St, Ortigas Center, Pasig',
      coordinates: { lat: 14.5853, lng: 121.0574 },
      timeWindow: {
        start: defaultTimeWindow.end + 30 * 60 * 1000, // 30 min after pickup ends
        end: defaultTimeWindow.end + 4 * 60 * 60 * 1000, // +4 hours from pickup end
      },
      instructions: 'Leave with guard if recipient not available',
    },
    package: {
      weight: 5.5, // kg
      dimensions: { l: 30, w: 20, h: 15 }, // cm
      description: 'Electronics package - Handle with care',
    },
    podId: undefined,
    podSignature: undefined,
    podTimestamp: undefined,
    podLocation: undefined,
    aiMetadata: undefined,
    createdAt: Date.now() - 60 * 60 * 1000, // 1 hour ago
    updatedAt: Date.now(),
    ...overrides,
  };
}

/**
 * Factory function to create a test vehicle
 * @param overrides - Optional properties to override defaults
 */
export function createTestVehicle(overrides: Partial<Doc<'vehicles'>> = {}): Doc<'vehicles'> {
  const companyId = overrides.companyId || ('comp_test_company' as Id<'companies'>);

  return {
    _id: 'vehicle_test_vehicle' as Id<'vehicles'>,
    companyId,
    plateNumber: 'ABC-1234',
    type: 'motorcycle',
    capacity: {
      weight: 50, // kg
      volume: 0.5, // cubic meters
      parcels: 20,
    },
    status: 'active',
    mileage: 15000, // km
    lastServiceDate: Date.now() - 30 * 24 * 60 * 60 * 1000, // 30 days ago
    nextServiceDue: Date.now() + 60 * 24 * 60 * 60 * 1000, // 60 days from now
    ...overrides,
  };
}

/**
 * Factory function to create a test GPS log entry
 * @param driverId - The driver ID for this log entry
 * @param overrides - Optional properties to override defaults
 */
export function createTestGPSLog(
  driverId: Id<'drivers'>,
  overrides: Partial<Doc<'gps_logs'>> = {}
): Doc<'gps_logs'> {
  return {
    _id: 'gps_test_log' as Id<'gps_logs'>,
    driverId,
    timestamp: Date.now(),
    coordinates: {
      lat: DEFAULT_COORDINATES.lat,
      lng: DEFAULT_COORDINATES.lng,
    },
    accuracy: 10,
    speed: 30, // km/h
    heading: 90, // degrees
    isMockLocation: false,
    isVPNDetected: false,
    batteryLevel: 85, // percentage
    ...overrides,
  };
}

/**
 * Factory function to create a test exception
 * @param overrides - Optional properties to override defaults
 */
export function createTestException(overrides: Partial<Doc<'exceptions'>> = {}): Doc<'exceptions'> {
  const companyId = overrides.companyId || ('comp_test_company' as Id<'companies'>);

  return {
    _id: 'exception_test_exception' as Id<'exceptions'>,
    companyId,
    type: 'geofence_violation',
    severity: 'medium',
    resolved: false,
    relatedEntityType: 'shipment',
    relatedEntityId: 'ship_test_shipment',
    detectedByAI: true,
    aiConfidence: 0.85,
    description: 'Driver deviated from planned route',
    evidence: {
      gpsLogIds: ['gps_test_log' as Id<'gps_logs'>],
      photoIds: [],
      metadata: {
        deviationDistance: 250, // meters
      },
    },
    resolvedBy: undefined,
    resolvedAt: undefined,
    resolution: undefined,
    createdAt: Date.now() - 30 * 60 * 1000, // 30 minutes ago
    ...overrides,
  };
}

/**
 * Factory function to create a test route
 * @param overrides - Optional properties to override defaults
 */
export function createTestRoute(overrides: Partial<Doc<'routes'>> = {}): Doc<'routes'> {
  const companyId = overrides.companyId || ('comp_test_company' as Id<'companies'>);
  const driverId = overrides.driverId || ('driver_test_driver' as Id<'drivers'>);
  const vehicleId = overrides.vehicleId || ('vehicle_test_vehicle' as Id<'vehicles'>);
  const shipmentId = overrides.shipmentIds?.[0] || ('ship_test_shipment' as Id<'shipments'>);

  return {
    _id: 'route_test_route' as Id<'routes'>,
    companyId,
    driverId,
    vehicleId,
    status: 'in_progress',
    shipmentIds: [shipmentId],
    optimizedOrder: [0],
    plannedRoute: {
      coordinates: [
        { lat: 14.5869, lng: 120.9698 }, // Pickup
        { lat: 14.5853, lng: 121.0574 }, // Delivery
      ],
      distance: 12500, // meters
      estimatedDuration: 1800, // seconds (30 minutes)
      generatedByAI: true,
    },
    actualRoute: [],
    startTime: Date.now() - 15 * 60 * 1000, // 15 minutes ago
    endTime: undefined,
    ...overrides,
  };
}

/**
 * Factory function to create a test AI workflow run log
 * @param overrides - Optional properties to override defaults
 */
export function createTestAIWorkflowRun(overrides: Partial<Doc<'ai_workflow_runs'>> = {}): Doc<'ai_workflow_runs'> {
  const companyId = overrides.companyId || ('comp_test_company' as Id<'companies'>);

  return {
    _id: 'aiwf_test_workflow' as Id<'ai_workflow_runs'>,
    companyId,
    flowName: 'autoDispatchFlow',
    input: {
      companyId: 'comp_test_company',
      timeWindow: '2 hours',
      maxRecommendations: 3,
    },
    output: {
      recommendations: [],
      alternativeOptions: [],
      reasoning: 'Test output',
    },
    model: 'gemini-2.0-flash',
    tokensUsed: {
      input: 1000,
      output: 500,
      total: 1500,
    },
    costUSD: 0.0015,
    latencyMs: 2500,
    status: 'success',
    errorMessage: undefined,
    traceId: 'trace_test_12345',
    triggeredBy: 'user_test_id',
    timestamp: Date.now() - 5 * 60 * 1000, // 5 minutes ago
    ...overrides,
  };
}

/**
 * Factory function to create a test audit log entry
 * @param overrides - Optional properties to override defaults
 */
export function createTestAuditLog(overrides: Partial<Doc<'audit_logs'>> = {}): Doc<'audit_logs'> {
  const companyId = overrides.companyId || ('comp_test_company' as Id<'companies'>);

  return {
    _id: 'audit_test_log' as Id<'audit_logs'>,
    companyId,
    userId: 'user_test_id',
    userRole: 'manager',
    action: 'shipment.assign_driver',
    entityType: 'shipment',
    entityId: 'ship_test_shipment',
    changes: {
      before: { driverId: undefined },
      after: { driverId: 'driver_test_driver' },
    },
    metadata: {
      assignedBy: 'AI',
      confidenceScore: 0.92,
    },
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    timestamp: Date.now() - 10 * 60 * 1000, // 10 minutes ago
    ...overrides,
  };
}

/**
 * Factory function to create a test knowledge document
 * @param overrides - Optional properties to override defaults
 */
export function createTestKnowledgeDoc(overrides: Partial<Doc<'knowledge_docs'>> = {}): Doc<'knowledge_docs'> {
  return {
    _id: 'kdoc_test_doc' as Id<'knowledge_docs'>,
    companyId: undefined,
    category: 'maintenance',
    title: 'Motorcycle Maintenance Guide',
    content: 'Regular maintenance schedule for motorcycles in tropical climates.',
    embedding: new Array(768).fill(0.1), // Dummy embedding for testing
    metadata: {
      source: 'manufacturer',
      vehicleType: 'motorcycle',
      lastUpdated: Date.now() - 7 * 24 * 60 * 60 * 1000, // 7 days ago
    },
    ...overrides,
  };
}

/**
 * Factory function to create a test maintenance reminder
 * @param overrides - Optional properties to override defaults
 */
export function createTestMaintenanceReminder(overrides: Partial<Doc<'maintenance_reminders'>> = {}): Doc<'maintenance_reminders'> {
  const vehicleId = overrides.vehicleId || ('vehicle_test_vehicle' as Id<'vehicles'>);
  const companyId = overrides.companyId || 'comp_test_company';

  return {
    _id: 'maint_test_reminder' as Id<'maintenance_reminders'>,
    vehicleId,
    companyId,
    urgency: 'week',
    predictedIssues: ['Brake pad wear detected', 'Oil change due'],
    recommendations: ['Replace front brake pads', 'Change engine oil'],
    nextServiceDate: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days from now
    status: 'pending',
    completedAt: undefined,
    createdAt: Date.now() - 1 * 60 * 60 * 1000, // 1 hour ago
    ...overrides,
  };
}

// ===== CLEANUP UTILITIES =====

/**
 * Stores created entity IDs for cleanup
 */
const testEntityIds = new Set<string>();

/**
 * Tracks an entity ID for cleanup
 * @param id - The entity ID to track
 */
export function trackTestId(id: string): void {
  testEntityIds.add(id);
}

/**
 * Clears all tracked test IDs
 */
export function clearTrackedTestIds(): void {
  testEntityIds.clear();
}

/**
 * Returns all tracked test IDs
 */
export function getTrackedTestIds(): string[] {
  return Array.from(testEntityIds);
}

/**
 * Mock cleanup function for test data
 * In real tests, this would call Convex mutations to delete test data
 * For unit tests with mocked context, this clears the mock data
 *
 * @param context - Mock Convex context
 * @param testData - Object containing arrays of test entities by type
 */
export async function clearTestData(
  context: MockConvexContext,
  testData: {
    companies?: Doc<'companies'>[];
    drivers?: Doc<'drivers'>[];
    customers?: Doc<'customers'>[];
    vehicles?: Doc<'vehicles'>[];
    shipments?: Doc<'shipments'>[];
    routes?: Doc<'routes'>[];
    gps_logs?: Doc<'gps_logs'>[];
    exceptions?: Doc<'exceptions'>[];
    audit_logs?: Doc<'audit_logs'>[];
    knowledge_docs?: Doc<'knowledge_docs'>[];
    maintenance_reminders?: Doc<'maintenance_reminders'>[];
    ai_workflow_runs?: Doc<'ai_workflow_runs'>[];
  }
): Promise<void> {
  // In a real test environment, this would call mutations to delete data
  // For mocked tests, we just clear the mock call history

  context.runQuery.mockClear();
  context.runMutation.mockClear();

  clearTrackedTestIds();
}

/**
 * Sets up mock return values for common queries
 * Useful for preparing a test context with data
 *
 * @param context - Mock Convex context
 * @param mockData - Object containing mock return values by query name
 */
export function setupMockQueryReturns(
  context: MockConvexContext,
  mockData: Record<string, unknown>
): void {
  Object.entries(mockData).forEach(([queryName, returnValue]) => {
    (context.runQuery as any).mockImplementation((name: string, args: Record<string, unknown>) => {
      if (name === queryName) {
        return Promise.resolve(returnValue);
      }
      return Promise.resolve(null);
    });
  });
}

/**
 * Sets up mock return values for common mutations
 * Useful for preparing a test context with expected mutation behavior
 *
 * @param context - Mock Convex context
 * @param mockData - Object containing mock return values by mutation name
 */
export function setupMockMutationReturns(
  context: MockConvexContext,
  mockData: Record<string, unknown>
): void {
  Object.entries(mockData).forEach(([mutationName, returnValue]) => {
    (context.runMutation as any).mockImplementation((name: string, args: Record<string, unknown>) => {
      if (name === mutationName) {
        return Promise.resolve(returnValue);
      }
      return Promise.resolve(null);
    });
  });
}

// ===== DATE/TIME HELPERS =====

/**
 * Creates a timestamp offset from now
 * @param minutesAgo - Minutes ago (negative) or in the future (positive)
 */
export function timestampMinutesAgo(minutesAgo: number): number {
  return Date.now() - minutesAgo * 60 * 1000;
}

/**
 * Creates a timestamp offset from now in hours
 * @param hoursAgo - Hours ago (negative) or in the future (positive)
 */
export function timestampHoursAgo(hoursAgo: number): number {
  return Date.now() - hoursAgo * 60 * 60 * 1000;
}

/**
 * Creates a timestamp offset from now in days
 * @param daysAgo - Days ago (negative) or in the future (positive)
 */
export function timestampDaysAgo(daysAgo: number): number {
  return Date.now() - daysAgo * 24 * 60 * 60 * 1000;
}

/**
 * Gets start of today (midnight)
 */
export function startOfToday(): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today.getTime();
}

/**
 * Gets end of today (23:59:59.999)
 */
export function endOfToday(): number {
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return today.getTime();
}

// ===== GEOGRAPHY HELPERS =====

/**
 * Metro Manila coordinates for common locations
 */
export const MANILA_LOCATIONS = {
  makati: { lat: 14.5547, lng: 121.0244 },
  ortigas: { lat: 14.5853, lng: 121.0574 },
  bonifacio: { lat: 14.5547, lng: 121.0548 },
  quezon_city: { lat: 14.6760, lng: 121.0437 },
  manila: { lat: 14.5995, lng: 120.9842 },
  pasay: { lat: 14.5378, lng: 121.0015 },
  taguig: { lat: 14.5176, lng: 121.0515 },
  paranaque: { lat: 14.4793, lng: 121.0198 },
  caloocan: { lat: 14.6507, lng: 120.9664 },
  malabon: { lat: 14.6604, lng: 120.9594 },
  navotas: { lat: 14.6549, lng: 120.9485 },
  san_juan: { lat: 14.6021, lng: 121.0320 },
  mandaluyong: { lat: 14.5794, lng: 121.0354 },
  pasig: { lat: 14.5764, lng: 121.0851 },
  marikina: { lat: 14.6238, lng: 121.0995 },
  las_pinas: { lat: 14.4378, lng: 120.9768 },
  muntinlupa: { lat: 14.3774, lng: 121.0268 },
} as const;

/**
 * Gets coordinates for a named Manila location
 * @param locationName - Name of the location
 */
export function getManilaLocation(locationName: 'makati' | 'ortigas' | 'bonifacio' | 'quezon_city' | 'manila' | 'pasay' | 'taguig' | 'paranaque' | 'caloocan' | 'malabon' | 'navotas' | 'san_juan' | 'mandaluyong' | 'pasig' | 'marikina' | 'las_pinas' | 'muntinlupa'): { lat: number; lng: number } {
  return MANILA_LOCATIONS[locationName];
}

// ===== FRAUD DETECTION TEST HELPERS =====

/**
 * Creates GPS logs that simulate teleportation fraud
 * @param driverId - Driver ID
 * @param startLocation - Starting coordinates
 * @param endLocation - Ending coordinates (impossibly far)
 * @param timeDiffSeconds - Time difference in seconds (default: 30 seconds)
 */
export function createTeleportationGPSLogs(
  driverId: Id<'drivers'>,
  startLocation: { lat: number; lng: number },
  endLocation: { lat: number; lng: number },
  timeDiffSeconds: number = 30
): Doc<'gps_logs'>[] {
  const startTime = Date.now() - timeDiffSeconds * 1000;

  return [
    createTestGPSLog(driverId, {
      _id: 'gps_teleport_start' as Id<'gps_logs'>,
      timestamp: startTime,
      coordinates: startLocation,
    }),
    createTestGPSLog(driverId, {
      _id: 'gps_teleport_end' as Id<'gps_logs'>,
      timestamp: Date.now(),
      coordinates: endLocation,
    }),
  ];
}

/**
 * Creates GPS logs that simulate mock location usage
 * @param driverId - Driver ID
 * @param count - Number of mock location entries
 */
export function createMockLocationGPSLogs(driverId: Id<'drivers'>, count: number = 5): Doc<'gps_logs'>[] {
  const logs: Doc<'gps_logs'>[] = [];
  const startTime = Date.now() - count * 60 * 1000; // Spread over last n minutes

  for (let i = 0; i < count; i++) {
    logs.push(
      createTestGPSLog(driverId, {
        _id: `gps_mock_${i}` as Id<'gps_logs'>,
        timestamp: startTime + i * 60 * 1000,
        isMockLocation: true,
      })
    );
  }

  return logs;
}

/**
 * Creates GPS logs that simulate VPN detection
 * @param driverId - Driver ID
 * @param count - Number of VPN entries
 */
export function createVPNGPSLogs(driverId: Id<'drivers'>, count: number = 3): Doc<'gps_logs'>[] {
  const logs: Doc<'gps_logs'>[] = [];
  const startTime = Date.now() - count * 60 * 1000;

  for (let i = 0; i < count; i++) {
    logs.push(
      createTestGPSLog(driverId, {
        _id: `gps_vpn_${i}` as Id<'gps_logs'>,
        timestamp: startTime + i * 60 * 1000,
        isVPNDetected: true,
      })
    );
  }

  return logs;
}

/**
 * Creates GPS logs that simulate route deviation
 * @param driverId - Driver ID
 * @param plannedRoute - Array of planned waypoint coordinates
 * @param deviationMeters - How far to deviate from planned route
 */
export function createRouteDeviationGPSLogs(
  driverId: Id<'drivers'>,
  plannedRoute: Array<{ lat: number; lng: number }>,
  deviationMeters: number = 250
): Doc<'gps_logs'>[] {
  const logs: Doc<'gps_logs'>[] = [];
  const now = Date.now();

  // Add logs that deviate from the planned route
  plannedRoute.forEach((waypoint, index) => {
    // Deviate by adding offset to coordinates (rough approximation)
    const latOffset = deviationMeters / 111320; // ~111km per degree latitude
    const lngOffset = deviationMeters / (111320 * Math.cos(waypoint.lat * Math.PI / 180));

    logs.push(
      createTestGPSLog(driverId, {
        _id: `gps_deviation_${index}` as Id<'gps_logs'>,
        timestamp: now - (plannedRoute.length - index) * 5 * 60 * 1000, // 5 min intervals
        coordinates: {
          lat: waypoint.lat + latOffset,
          lng: waypoint.lng + lngOffset,
        },
      })
    );
  });

  return logs;
}

/**
 * Creates GPS logs with gaps (simulating signal loss)
 * @param driverId - Driver ID
 * @param gapMinutes - Length of gap in minutes
 */
export function createGPSLogGaps(driverId: Id<'drivers'>, gapMinutes: number = 10): Doc<'gps_logs'>[] {
  const now = Date.now();
  const gapStart = now - gapMinutes * 60 * 1000;

  return [
    createTestGPSLog(driverId, {
      _id: 'gps_gap_before' as Id<'gps_logs'>,
      timestamp: gapStart - 60 * 1000, // 1 minute before gap
      coordinates: MANILA_LOCATIONS.makati,
    }),
    createTestGPSLog(driverId, {
      _id: 'gps_gap_after' as Id<'gps_logs'>,
      timestamp: now, // After gap
      coordinates: MANILA_LOCATIONS.ortigas, // Different location
    }),
  ];
}
