/**
 * NEXUS Fleet Management Platform
 *
 * Test Fixtures: AI Dispatch Scenarios
 *
 * Pre-defined test scenarios for auto-dispatch AI flow testing.
 * Covers various dispatch scenarios: optimal assignment, constraints,
 * traffic conditions, and edge cases.
 *
 * @module ai/__tests__/fixtures/dispatchScenarios
 */

import type { Id } from '../../../convex/_generated/dataModel';

/**
 * Helper to create time windows for scenarios
 */
function createScenarioTimeWindow(
  startOffsetHours: number,
  endOffsetHours: number
): { start: number; end: number } {
  const now = Date.now();
  const today = new Date(now);
  today.setHours(9, 0, 0, 0); // Start from 9 AM

  return {
    start: today.getTime() + startOffsetHours * 60 * 60 * 1000,
    end: today.getTime() + endOffsetHours * 60 * 60 * 1000,
  };
}

/**
 * SCENARIO 1: Optimal Assignment
 *
 * Three pending shipments, three available drivers with optimal matching
 * based on location, vehicle capacity, and driver performance.
 */
export const optimalAssignmentScenario = {
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  timeWindow: '2 hours',
  maxRecommendations: 3,

  pendingShipments: [
    {
      _id: 'ship_scenario1_001' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario1_001' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'normal' as const,
      pickup: {
        address: 'Makati CBD, Makati City',
        coordinates: { lat: 14.5547, lng: 121.0244 },
        timeWindow: createScenarioTimeWindow(0, 2),
      },
      delivery: {
        address: 'BGC, Taguig City',
        coordinates: { lat: 14.5547, lng: 121.0548 },
        timeWindow: createScenarioTimeWindow(2, 4),
        instructions: 'Standard delivery',
      },
      package: {
        weight: 5.0,
        dimensions: { l: 30, w: 20, h: 15 },
        description: 'Standard package',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 60 * 60 * 1000,
      updatedAt: Date.now(),
    },
    {
      _id: 'ship_scenario1_002' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario1_002' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'normal' as const,
      pickup: {
        address: 'Quezon City',
        coordinates: { lat: 14.6760, lng: 121.0437 },
        timeWindow: createScenarioTimeWindow(0, 2),
      },
      delivery: {
        address: 'Marikina City',
        coordinates: { lat: 14.6238, lng: 121.0995 },
        timeWindow: createScenarioTimeWindow(2, 4),
        instructions: 'Standard delivery',
      },
      package: {
        weight: 8.0,
        dimensions: { l: 40, w: 30, h: 25 },
        description: 'Medium package',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 45 * 60 * 1000,
      updatedAt: Date.now(),
    },
    {
      _id: 'ship_scenario1_003' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario1_003' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'normal' as const,
      pickup: {
        address: 'Pasay City',
        coordinates: { lat: 14.5378, lng: 121.0015 },
        timeWindow: createScenarioTimeWindow(0, 2),
      },
      delivery: {
        address: 'Paranaque City',
        coordinates: { lat: 14.4793, lng: 121.0198 },
        timeWindow: createScenarioTimeWindow(2, 4),
        instructions: 'Standard delivery',
      },
      package: {
        weight: 3.0,
        dimensions: { l: 25, w: 18, h: 12 },
        description: 'Small package',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 30 * 60 * 1000,
      updatedAt: Date.now(),
    },
  ],

  availableDrivers: [
    {
      _id: 'driver_scenario1_001' as Id<'drivers'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      userId: 'user_scenario1_001',
      name: 'Driver Makati',
      phone: '+63911000001',
      licenseNumber: 'LIC-SCEN1-001',
      licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
      assignedVehicleId: 'vehicle_scenario1_001' as Id<'vehicles'>,
      status: 'active' as const,
      currentLocation: {
        lat: 14.5547,
        lng: 121.0244,
        timestamp: Date.now(),
        accuracy: 10,
      },
      performanceMetrics: {
        completionRate: 0.95,
        avgDeliveryTime: 1800,
        fraudIncidents: 0,
      },
    },
    {
      _id: 'driver_scenario1_002' as Id<'drivers'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      userId: 'user_scenario1_002',
      name: 'Driver QC',
      phone: '+63911000002',
      licenseNumber: 'LIC-SCEN1-002',
      licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
      assignedVehicleId: 'vehicle_scenario1_002' as Id<'vehicles'>,
      status: 'active' as const,
      currentLocation: {
        lat: 14.6760,
        lng: 121.0437,
        timestamp: Date.now(),
        accuracy: 10,
      },
      performanceMetrics: {
        completionRate: 0.92,
        avgDeliveryTime: 2000,
        fraudIncidents: 0,
      },
    },
    {
      _id: 'driver_scenario1_003' as Id<'drivers'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      userId: 'user_scenario1_003',
      name: 'Driver Pasay',
      phone: '+63911000003',
      licenseNumber: 'LIC-SCEN1-003',
      licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
      assignedVehicleId: 'vehicle_scenario1_003' as Id<'vehicles'>,
      status: 'active' as const,
      currentLocation: {
        lat: 14.5378,
        lng: 121.0015,
        timestamp: Date.now(),
        accuracy: 10,
      },
      performanceMetrics: {
        completionRate: 0.98,
        avgDeliveryTime: 1700,
        fraudIncidents: 0,
      },
    },
  ],

  expectedRecommendations: [
    {
      shipmentId: 'ship_scenario1_001',
      driverId: 'driver_scenario1_001',
      confidence: 0.95,
      reasoning: 'Driver is closest to pickup location and has high completion rate',
    },
    {
      shipmentId: 'ship_scenario1_002',
      driverId: 'driver_scenario1_002',
      confidence: 0.92,
      reasoning: 'Driver proximity and suitable vehicle capacity for medium package',
    },
    {
      shipmentId: 'ship_scenario1_003',
      driverId: 'driver_scenario1_003',
      confidence: 0.98,
      reasoning: 'Excellent performance metrics and optimal location match',
    },
  ],
};

/**
 * SCENARIO 2: Capacity Constraints
 *
 * Shipment requires heavy cargo capacity, only some drivers can accommodate.
 */
export const capacityConstraintsScenario = {
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  timeWindow: '2 hours',
  maxRecommendations: 3,

  pendingShipments: [
    {
      _id: 'ship_scenario2_heavy' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario2_001' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'high' as const,
      pickup: {
        address: 'Port Area, Manila',
        coordinates: { lat: 14.5869, lng: 120.9698 },
        timeWindow: createScenarioTimeWindow(0, 2),
      },
      delivery: {
        address: 'Caloocan City',
        coordinates: { lat: 14.6507, lng: 120.9664 },
        timeWindow: createScenarioTimeWindow(2, 4),
        instructions: 'Heavy cargo - requires truck with lift',
      },
      package: {
        weight: 150.0, // Heavy cargo
        dimensions: { l: 120, w: 80, h: 100 },
        description: 'Industrial equipment - Generator',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 60 * 60 * 1000,
      updatedAt: Date.now(),
    },
  ],

  availableDrivers: [
    {
      _id: 'driver_scenario2_motorcycle' as Id<'drivers'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      userId: 'user_scenario2_001',
      name: 'Motorcycle Driver',
      phone: '+63912000001',
      licenseNumber: 'LIC-SCEN2-001',
      licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
      assignedVehicleId: 'vehicle_scenario2_motorcycle' as Id<'vehicles'>,
      status: 'active' as const,
      currentLocation: {
        lat: 14.5995,
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10,
      },
      performanceMetrics: {
        completionRate: 0.95,
        avgDeliveryTime: 1800,
        fraudIncidents: 0,
      },
    },
    {
      _id: 'driver_scenario2_truck' as Id<'drivers'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      userId: 'user_scenario2_002',
      name: 'Truck Driver',
      phone: '+63912000002',
      licenseNumber: 'LIC-SCEN2-002',
      licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
      assignedVehicleId: 'vehicle_scenario2_truck' as Id<'vehicles'>,
      status: 'active' as const,
      currentLocation: {
        lat: 14.5869,
        lng: 120.9698,
        timestamp: Date.now(),
        accuracy: 10,
      },
      performanceMetrics: {
        completionRate: 0.90,
        avgDeliveryTime: 2400,
        fraudIncidents: 0,
      },
    },
  ],

  expectedRecommendations: [
    {
      shipmentId: 'ship_scenario2_heavy',
      driverId: 'driver_scenario2_truck',
      confidence: 0.90,
      reasoning: 'Only driver with truck capable of handling 150kg cargo. Motorcycle driver excluded due to capacity constraints.',
    },
  ],
};

/**
 * SCENARIO 3: Urgent Priority
 *
 * Multiple urgent shipments require prioritization based on time windows.
 */
export const urgentPriorityScenario = {
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  timeWindow: '1 hour',
  maxRecommendations: 3,

  pendingShipments: [
    {
      _id: 'ship_scenario3_urgent1' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario3_001' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'urgent' as const,
      pickup: {
        address: 'Makati City',
        coordinates: { lat: 14.5547, lng: 121.0244 },
        timeWindow: createScenarioTimeWindow(0, 0.5), // 30 min window
      },
      delivery: {
        address: 'BGC, Taguig',
        coordinates: { lat: 14.5547, lng: 121.0548 },
        timeWindow: createScenarioTimeWindow(0.5, 1),
        instructions: 'URGENT: Medical supplies',
      },
      package: {
        weight: 2.0,
        dimensions: { l: 20, w: 15, h: 10 },
        description: 'Medical supplies - Temperature sensitive',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 15 * 60 * 1000,
      updatedAt: Date.now(),
    },
    {
      _id: 'ship_scenario3_urgent2' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario3_002' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'urgent' as const,
      pickup: {
        address: 'Ortigas, Pasig',
        coordinates: { lat: 14.5853, lng: 121.0574 },
        timeWindow: createScenarioTimeWindow(0, 0.5),
      },
      delivery: {
        address: 'San Juan, Metro Manila',
        coordinates: { lat: 14.6021, lng: 121.0320 },
        timeWindow: createScenarioTimeWindow(0.5, 1),
        instructions: 'URGENT: Legal documents',
      },
      package: {
        weight: 1.0,
        dimensions: { l: 15, w: 12, h: 8 },
        description: 'Legal documents - Confidential',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 10 * 60 * 1000,
      updatedAt: Date.now(),
    },
  ],

  availableDrivers: [
    {
      _id: 'driver_scenario3_001' as Id<'drivers'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      userId: 'user_scenario3_001',
      name: 'Driver 1 - Available',
      phone: '+63913000001',
      licenseNumber: 'LIC-SCEN3-001',
      licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
      assignedVehicleId: 'vehicle_scenario3_001' as Id<'vehicles'>,
      status: 'active' as const,
      currentLocation: {
        lat: 14.5547,
        lng: 121.0244,
        timestamp: Date.now(),
        accuracy: 10,
      },
      performanceMetrics: {
        completionRate: 0.95,
        avgDeliveryTime: 1500,
        fraudIncidents: 0,
      },
    },
  ],

  expectedRecommendations: [
    {
      shipmentId: 'ship_scenario3_urgent1',
      driverId: 'driver_scenario3_001',
      confidence: 0.92,
      reasoning: 'Urgent medical supplies prioritized. Driver can complete within tight 30-min window.',
    },
  ],
};

/**
 * SCENARIO 4: Traffic Conditions
 *
 * Shipments during rush hour with traffic-aware routing.
 */
export const trafficConditionsScenario = {
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  timeWindow: '2 hours',
  maxRecommendations: 3,

  pendingShipments: [
    {
      _id: 'ship_scenario4_rushhour' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario4_001' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'normal' as const,
      pickup: {
        address: 'Navotas, Metro Manila',
        coordinates: { lat: 14.6549, lng: 120.9485 },
        timeWindow: createScenarioTimeWindow(0, 2), // Rush hour: 9-11 AM
      },
      delivery: {
        address: 'Makati CBD',
        coordinates: { lat: 14.5547, lng: 121.0244 },
        timeWindow: createScenarioTimeWindow(2, 4),
        instructions: 'Expect heavy traffic on C4 road',
      },
      package: {
        weight: 5.0,
        dimensions: { l: 30, w: 20, h: 15 },
        description: 'Standard package',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 60 * 60 * 1000,
      updatedAt: Date.now(),
    },
  ],

  availableDrivers: [
    {
      _id: 'driver_scenario4_001' as Id<'drivers'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      userId: 'user_scenario4_001',
      name: 'Driver 1 - Navotas',
      phone: '+63914000001',
      licenseNumber: 'LIC-SCEN4-001',
      licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
      assignedVehicleId: 'vehicle_scenario4_001' as Id<'vehicles'>,
      status: 'active' as const,
      currentLocation: {
        lat: 14.6549,
        lng: 120.9485,
        timestamp: Date.now(),
        accuracy: 10,
      },
      performanceMetrics: {
        completionRate: 0.90,
        avgDeliveryTime: 2400, // Longer due to traffic
        fraudIncidents: 0,
      },
    },
  ],

  expectedRecommendations: [
    {
      shipmentId: 'ship_scenario4_rushhour',
      driverId: 'driver_scenario4_001',
      confidence: 0.85,
      reasoning: 'Driver is at pickup location, but rush hour traffic will extend delivery time. Route optimization recommended.',
      route: {
        distance: 12500,
        duration: 3600, // 1 hour due to traffic
        trafficDelay: 1200, // 20 min delay
      },
    },
  ],
};

/**
 * SCENARIO 5: No Available Drivers
 *
 * Pending shipments but no active drivers available.
 */
export const noAvailableDriversScenario = {
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  timeWindow: '2 hours',
  maxRecommendations: 3,

  pendingShipments: [
    {
      _id: 'ship_scenario5_nodriver' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario5_001' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'normal' as const,
      pickup: {
        address: 'Makati City',
        coordinates: { lat: 14.5547, lng: 121.0244 },
        timeWindow: createScenarioTimeWindow(0, 2),
      },
      delivery: {
        address: 'BGC, Taguig',
        coordinates: { lat: 14.5547, lng: 121.0548 },
        timeWindow: createScenarioTimeWindow(2, 4),
        instructions: 'Standard delivery',
      },
      package: {
        weight: 5.0,
        dimensions: { l: 30, w: 20, h: 15 },
        description: 'Standard package',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 60 * 60 * 1000,
      updatedAt: Date.now(),
    },
  ],

  availableDrivers: [], // No drivers available

  expectedRecommendations: [],
  expectedOutput: {
    recommendations: [],
    alternativeOptions: [
      {
        scenario: 'No drivers available',
        tradeoffs: 'Consider activating standby drivers or outsourcing to third-party logistics',
      },
    ],
    reasoning: 'No active drivers available for assignment. All drivers are either inactive, on break, or already assigned to routes.',
    tokensUsed: { input: 500, output: 100, total: 600 },
  },
};

/**
 * SCENARIO 6: Multi-Stop Route Optimization
 *
 * Multiple shipments that can be combined into an efficient multi-stop route.
 */
export const multiStopOptimizationScenario = {
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  timeWindow: '4 hours',
  maxRecommendations: 5,

  pendingShipments: [
    {
      _id: 'ship_scenario6_stop1' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario6_001' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'normal' as const,
      pickup: {
        address: 'Makati City',
        coordinates: { lat: 14.5547, lng: 121.0244 },
        timeWindow: createScenarioTimeWindow(0, 1),
      },
      delivery: {
        address: 'BGC, Taguig',
        coordinates: { lat: 14.5547, lng: 121.0548 },
        timeWindow: createScenarioTimeWindow(1, 2),
        instructions: 'Stop 1',
      },
      package: {
        weight: 3.0,
        dimensions: { l: 25, w: 18, h: 12 },
        description: 'Package for Stop 1',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 60 * 60 * 1000,
      updatedAt: Date.now(),
    },
    {
      _id: 'ship_scenario6_stop2' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario6_002' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'normal' as const,
      pickup: {
        address: 'BGC, Taguig',
        coordinates: { lat: 14.5547, lng: 121.0548 },
        timeWindow: createScenarioTimeWindow(1, 2),
      },
      delivery: {
        address: 'Ortigas, Pasig',
        coordinates: { lat: 14.5853, lng: 121.0574 },
        timeWindow: createScenarioTimeWindow(2, 3),
        instructions: 'Stop 2',
      },
      package: {
        weight: 4.0,
        dimensions: { l: 28, w: 20, h: 14 },
        description: 'Package for Stop 2',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 50 * 60 * 1000,
      updatedAt: Date.now(),
    },
    {
      _id: 'ship_scenario6_stop3' as Id<'shipments'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      customerId: 'customer_scenario6_003' as Id<'customers'>,
      driverId: undefined,
      status: 'pending' as const,
      priority: 'normal' as const,
      pickup: {
        address: 'Ortigas, Pasig',
        coordinates: { lat: 14.5853, lng: 121.0574 },
        timeWindow: createScenarioTimeWindow(2, 3),
      },
      delivery: {
        address: 'Quezon City',
        coordinates: { lat: 14.6760, lng: 121.0437 },
        timeWindow: createScenarioTimeWindow(3, 4),
        instructions: 'Stop 3',
      },
      package: {
        weight: 5.0,
        dimensions: { l: 30, w: 22, h: 16 },
        description: 'Package for Stop 3',
      },
      podId: undefined,
      podSignature: undefined,
      podTimestamp: undefined,
      podLocation: undefined,
      aiMetadata: undefined,
      createdAt: Date.now() - 40 * 60 * 1000,
      updatedAt: Date.now(),
    },
  ],

  availableDrivers: [
    {
      _id: 'driver_scenario6_multi' as Id<'drivers'>,
      companyId: 'comp_test_fleet_001' as Id<'companies'>,
      userId: 'user_scenario6_001',
      name: 'Multi-Stop Driver',
      phone: '+63915000001',
      licenseNumber: 'LIC-SCEN6-001',
      licenseExpiry: Date.now() + 365 * 24 * 60 * 60 * 1000,
      assignedVehicleId: 'vehicle_scenario6_001' as Id<'vehicles'>,
      status: 'active' as const,
      currentLocation: {
        lat: 14.5547,
        lng: 121.0244,
        timestamp: Date.now(),
        accuracy: 10,
      },
      performanceMetrics: {
        completionRate: 0.95,
        avgDeliveryTime: 1800,
        fraudIncidents: 0,
      },
    },
  ],

  expectedRecommendations: [
    {
      shipmentId: 'ship_scenario6_stop1',
      driverId: 'driver_scenario6_multi',
      confidence: 0.92,
      reasoning: 'Multi-stop route optimization: Makati → BGC → Ortigas → QC minimizes total distance and time',
      route: {
        optimizedOrder: [0, 1, 2],
        totalDistance: 15000,
        totalDuration: 5400, // 90 minutes
      },
    },
  ],
};

/**
 * All dispatch scenarios
 */
export const allDispatchScenarios = [
  optimalAssignmentScenario,
  capacityConstraintsScenario,
  urgentPriorityScenario,
  trafficConditionsScenario,
  noAvailableDriversScenario,
  multiStopOptimizationScenario,
];

/**
 * Get scenario by name
 */
export function getDispatchScenarioByName(
  name: string
): typeof allDispatchScenarios[number] | undefined {
  const scenarios: Record<string, typeof allDispatchScenarios[number]> = {
    optimalAssignment: optimalAssignmentScenario,
    capacityConstraints: capacityConstraintsScenario,
    urgentPriority: urgentPriorityScenario,
    trafficConditions: trafficConditionsScenario,
    noAvailableDrivers: noAvailableDriversScenario,
    multiStopOptimization: multiStopOptimizationScenario,
  };

  return scenarios[name];
}

/**
 * Get scenarios by complexity
 */
export const dispatchScenariosByComplexity = {
  simple: [optimalAssignmentScenario, noAvailableDriversScenario],
  moderate: [capacityConstraintsScenario, urgentPriorityScenario],
  complex: [trafficConditionsScenario, multiStopOptimizationScenario],
};
