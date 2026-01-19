/**
 * NEXUS Fleet Management Platform
 *
 * Test Fixtures: Shipments
 *
 * Pre-defined test shipments covering various statuses, priorities, and scenarios
 * for testing dispatch logic, status transitions, and AI assignment features.
 *
 * @module convex/__tests__/fixtures/shipments
 */

import type { Doc, Id } from '../../_generated/dataModel';

/**
 * Helper to create time windows for testing
 */
function createTimeWindow(startOffsetHours: number, endOffsetHours: number): { start: number; end: number } {
  const now = Date.now();
  const today = new Date(now);
  today.setHours(9, 0, 0, 0); // Start from 9 AM

  return {
    start: today.getTime() + startOffsetHours * 60 * 60 * 1000,
    end: today.getTime() + endOffsetHours * 60 * 60 * 1000,
  };
}

/**
 * Test Shipment 1 - Pending, Normal Priority
 *
 * Status: pending (awaiting driver assignment)
 * Priority: normal
 * Route: Manila Port Area to Ortigas Center
 */
export const testShipment1: Doc<'shipments'> = {
  _id: 'ship_test_001' as Id<'shipments'>,
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  customerId: 'customer_test_001' as Id<'customers'>,
  driverId: undefined,
  status: 'pending',
  priority: 'normal',
  pickup: {
    address: 'Warehouse A, Manila South Harbor, Port Area, Manila',
    coordinates: { lat: 14.5869, lng: 120.9698 },
    timeWindow: createTimeWindow(0, 2), // 9 AM - 11 AM
  },
  delivery: {
    address: 'Ortigas Center, Pasig City (Mega Tower Building)',
    coordinates: { lat: 14.5853, lng: 121.0574 },
    timeWindow: createTimeWindow(2, 4), // 11 AM - 1 PM
    instructions: 'Proceed to 15th floor reception. Contact recipient upon arrival.',
  },
  package: {
    weight: 3.5,
    dimensions: { l: 25, w: 18, h: 12 },
    description: 'Electronics - LED Monitor',
  },
  podId: undefined,
  podSignature: undefined,
  podTimestamp: undefined,
  podLocation: undefined,
  aiMetadata: undefined,
  createdAt: Date.now() - 2 * 60 * 60 * 1000, // 2 hours ago
  updatedAt: Date.now() - 30 * 60 * 1000, // 30 minutes ago
};

/**
 * Test Shipment 2 - Pending, Urgent Priority
 *
 * Status: pending
 * Priority: urgent (rush delivery)
 * Route: Makati CBD to Bonifacio Global City
 */
export const testShipment2: Doc<'shipments'> = {
  _id: 'ship_test_002' as Id<'shipments'>,
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  customerId: 'customer_test_002' as Id<'customers'>,
  driverId: undefined,
  status: 'pending',
  priority: 'urgent',
  pickup: {
    address: 'Ayala Avenue, Makati City (Glorietta Mall)',
    coordinates: { lat: 14.5547, lng: 121.0244 },
    timeWindow: createTimeWindow(0, 1), // 9 AM - 10 AM
  },
  delivery: {
    address: 'Bonifacio High Street, BGC, Taguig City',
    coordinates: { lat: 14.5547, lng: 121.0548 },
    timeWindow: createTimeWindow(1, 2), // 10 AM - 11 AM
    instructions: 'URGENT: Medical supplies. Deliver immediately.',
  },
  package: {
    weight: 2.0,
    dimensions: { l: 20, w: 15, h: 10 },
    description: 'Medical Supplies - Temperature Sensitive',
  },
  podId: undefined,
  podSignature: undefined,
  podTimestamp: undefined,
  podLocation: undefined,
  aiMetadata: undefined,
  createdAt: Date.now() - 30 * 60 * 1000, // 30 minutes ago
  updatedAt: Date.now() - 5 * 60 * 1000, // 5 minutes ago
};

/**
 * Test Shipment 3 - In Transit
 *
 * Status: in_transit
 * Priority: normal
 * Route: Quezon City to Marikina
 * Driver: Assigned
 */
export const testShipment3: Doc<'shipments'> = {
  _id: 'ship_test_003' as Id<'shipments'>,
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  customerId: 'customer_test_003' as Id<'customers'>,
  driverId: 'driver_test_001' as Id<'drivers'>,
  status: 'in_transit',
  priority: 'normal',
  pickup: {
    address: 'SM North EDSA, Quezon City',
    coordinates: { lat: 14.6760, lng: 121.0437 },
    timeWindow: createTimeWindow(-2, 0), // 7 AM - 9 AM (earlier today)
  },
  delivery: {
    address: 'Riverbanks Center, Marikina City',
    coordinates: { lat: 14.6238, lng: 121.0995 },
    timeWindow: createTimeWindow(0, 2), // 9 AM - 11 AM
    instructions: 'Leave at guard house if recipient unavailable.',
  },
  package: {
    weight: 8.0,
    dimensions: { l: 40, w: 30, h: 25 },
    description: 'Furniture - Coffee Table',
  },
  podId: undefined,
  podSignature: undefined,
  podTimestamp: undefined,
  podLocation: undefined,
  aiMetadata: {
    assignedByAI: true,
    confidenceScore: 0.92,
    reasoning: 'Driver has high completion rate and is nearby pickup location',
    modelUsed: 'gemini-2.0-flash',
  },
  createdAt: Date.now() - 4 * 60 * 60 * 1000, // 4 hours ago
  updatedAt: Date.now() - 15 * 60 * 1000, // 15 minutes ago
};

/**
 * Test Shipment 4 - Delivered with POD
 *
 * Status: delivered
 * Priority: normal
 * Route: Pasay to Paranaque
 * Driver: Completed
 * POD: Submitted
 */
export const testShipment4: Doc<'shipments'> = {
  _id: 'ship_test_004' as Id<'shipments'>,
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  customerId: 'customer_test_004' as Id<'customers'>,
  driverId: 'driver_test_002' as Id<'drivers'>,
  status: 'delivered',
  priority: 'normal',
  pickup: {
    address: 'NAIA Terminal 3, Pasay City',
    coordinates: { lat: 14.5378, lng: 121.0015 },
    timeWindow: createTimeWindow(-6, -4), // 3 AM - 5 AM (early today)
  },
  delivery: {
    address: 'SM City Sucat, Paranaque City',
    coordinates: { lat: 14.4793, lng: 121.0198 },
    timeWindow: createTimeWindow(-4, -2), // 5 AM - 7 AM
    instructions: 'Recipient available at loading bay.',
  },
  package: {
    weight: 15.0,
    dimensions: { l: 50, w: 40, h: 35 },
    description: 'Luggage - Multiple Bags',
  },
  podId: 'storage_pod_004' as Id<'_storage'>,
  podSignature: 'Maria Santos / 9:45 AM',
  podTimestamp: Date.now() - 2 * 60 * 60 * 1000, // 2 hours ago
  podLocation: { lat: 14.4793, lng: 121.0198 },
  aiMetadata: {
    assignedByAI: false,
    confidenceScore: 1.0,
    reasoning: 'Manually assigned by manager',
    modelUsed: 'none',
  },
  createdAt: Date.now() - 8 * 60 * 60 * 1000, // 8 hours ago
  updatedAt: Date.now() - 2 * 60 * 60 * 1000, // 2 hours ago
};

/**
 * Test Shipment 5 - Failed Delivery
 *
 * Status: failed
 * Priority: high
 * Route: Caloocan to Malabon
 * Reason: Recipient unavailable
 */
export const testShipment5: Doc<'shipments'> = {
  _id: 'ship_test_005' as Id<'shipments'>,
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  customerId: 'customer_test_005' as Id<'customers'>,
  driverId: 'driver_test_003' as Id<'drivers'>,
  status: 'failed',
  priority: 'high',
  pickup: {
    address: 'Monumento, Caloocan City',
    coordinates: { lat: 14.6507, lng: 120.9664 },
    timeWindow: createTimeWindow(-4, -2), // 5 AM - 7 AM
  },
  delivery: {
    address: 'Robinsons Place Malabon',
    coordinates: { lat: 14.6604, lng: 120.9594 },
    timeWindow: createTimeWindow(-2, 0), // 7 AM - 9 AM
    instructions: 'Call recipient 15 minutes before arrival.',
  },
  package: {
    weight: 5.5,
    dimensions: { l: 35, w: 25, h: 20 },
    description: 'Appliances - Microwave Oven',
  },
  podId: undefined,
  podSignature: undefined,
  podTimestamp: undefined,
  podLocation: undefined,
  aiMetadata: {
    assignedByAI: true,
    confidenceScore: 0.85,
    reasoning: 'Driver available within time window',
    modelUsed: 'gemini-2.0-flash',
  },
  createdAt: Date.now() - 6 * 60 * 60 * 1000, // 6 hours ago
  updatedAt: Date.now() - 1 * 60 * 60 * 1000, // 1 hour ago
};

/**
 * Test Shipment 6 - Pending, Heavy Package
 *
 * Status: pending
 * Priority: high
 * Route: Las Pinas to Muntinlupa
 * Package: Heavy (requires truck)
 */
export const testShipment6: Doc<'shipments'> = {
  _id: 'ship_test_006' as Id<'shipments'>,
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  customerId: 'customer_test_006' as Id<'customers'>,
  driverId: undefined,
  status: 'pending',
  priority: 'high',
  pickup: {
    address: 'Alabang-Zapote Road, Las Pinas City',
    coordinates: { lat: 14.4378, lng: 120.9768 },
    timeWindow: createTimeWindow(1, 3), // 10 AM - 12 PM
  },
  delivery: {
    address: 'Festival Mall, Alabang, Muntinlupa City',
    coordinates: { lat: 14.3774, lng: 121.0268 },
    timeWindow: createTimeWindow(3, 5), // 12 PM - 2 PM
    instructions: 'Use service entrance. Requires pallet jack.',
  },
  package: {
    weight: 150.0, // Heavy - requires truck
    dimensions: { l: 120, w: 80, h: 100 },
    description: 'Industrial Equipment - Generator',
  },
  podId: undefined,
  podSignature: undefined,
  podTimestamp: undefined,
  podLocation: undefined,
  aiMetadata: undefined,
  createdAt: Date.now() - 1 * 60 * 60 * 1000, // 1 hour ago
  updatedAt: Date.now() - 10 * 60 * 1000, // 10 minutes ago
};

/**
 * Test Shipment 7 - Pending, Low Priority
 *
 * Status: pending
 * Priority: low
 * Route: San Juan to Mandaluyong
 */
export const testShipment7: Doc<'shipments'> = {
  _id: 'ship_test_007' as Id<'shipments'>,
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  customerId: 'customer_test_007' as Id<'customers'>,
  driverId: undefined,
  status: 'pending',
  priority: 'low',
  pickup: {
    address: 'Greenhills Shopping Center, San Juan City',
    coordinates: { lat: 14.6021, lng: 121.0320 },
    timeWindow: createTimeWindow(2, 5), // 11 AM - 2 PM
  },
  delivery: {
    address: 'EDSA Shangri-La, Mandaluyong City',
    coordinates: { lat: 14.5794, lng: 121.0354 },
    timeWindow: createTimeWindow(5, 7), // 2 PM - 4 PM
    instructions: 'Standard delivery. No special instructions.',
  },
  package: {
    weight: 1.5,
    dimensions: { l: 15, w: 12, h: 8 },
    description: 'Small Package - Books',
  },
  podId: undefined,
  podSignature: undefined,
  podTimestamp: undefined,
  podLocation: undefined,
  aiMetadata: undefined,
  createdAt: Date.now() - 3 * 60 * 60 * 1000, // 3 hours ago
  updatedAt: Date.now() - 45 * 60 * 1000, // 45 minutes ago
};

/**
 * Test Shipment 8 - In Transit, Multiple Stops
 *
 * Status: in_transit
 * Priority: normal
 * Route: Pasig to Taguig (via multiple waypoints)
 */
export const testShipment8: Doc<'shipments'> = {
  _id: 'ship_test_008' as Id<'shipments'>,
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  customerId: 'customer_test_008' as Id<'customers'>,
  driverId: 'driver_test_001' as Id<'drivers'>,
  status: 'in_transit',
  priority: 'normal',
  pickup: {
    address: 'Tiendesitas, Pasig City',
    coordinates: { lat: 14.5764, lng: 121.0851 },
    timeWindow: createTimeWindow(-1, 1), // 8 AM - 10 AM
  },
  delivery: {
    address: 'Market! Market!, Taguig City',
    coordinates: { lat: 14.5176, lng: 121.0515 },
    timeWindow: createTimeWindow(1, 3), // 10 AM - 12 PM
    instructions: 'Multiple stops. Check manifest for order.',
  },
  package: {
    weight: 12.0,
    dimensions: { l: 45, w: 35, h: 30 },
    description: 'Multiple Packages - Check Manifest',
  },
  podId: undefined,
  podSignature: undefined,
  podTimestamp: undefined,
  podLocation: undefined,
  aiMetadata: {
    assignedByAI: true,
    confidenceScore: 0.88,
    reasoning: 'Optimized route based on traffic patterns',
    modelUsed: 'gemini-2.0-flash',
  },
  createdAt: Date.now() - 3 * 60 * 60 * 1000, // 3 hours ago
  updatedAt: Date.now() - 20 * 60 * 1000, // 20 minutes ago
};

/**
 * Test Shipment 9 - Cancelled
 *
 * Status: cancelled
 * Priority: normal
 * Reason: Customer request
 */
export const testShipment9: Doc<'shipments'> = {
  _id: 'ship_test_009' as Id<'shipments'>,
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  customerId: 'customer_test_009' as Id<'customers'>,
  driverId: undefined,
  status: 'cancelled',
  priority: 'normal',
  pickup: {
    address: 'Manila North Cemetery, Caloocan City',
    coordinates: { lat: 14.6507, lng: 120.9664 },
    timeWindow: createTimeWindow(-8, -6), // 1 AM - 3 AM (early today)
  },
  delivery: {
    address: 'Valenzuela City Hall',
    coordinates: { lat: 14.6722, lng: 120.9835 },
    timeWindow: createTimeWindow(-6, -4), // 3 AM - 5 AM
    instructions: 'Cancelled by customer request.',
  },
  package: {
    weight: 4.0,
    dimensions: { l: 30, w: 22, h: 18 },
    description: 'Gift Items - Cancelled',
  },
  podId: undefined,
  podSignature: undefined,
  podTimestamp: undefined,
  podLocation: undefined,
  aiMetadata: undefined,
  createdAt: Date.now() - 12 * 60 * 60 * 1000, // 12 hours ago
  updatedAt: Date.now() - 10 * 60 * 60 * 1000, // 10 hours ago
};

/**
 * Test Shipment 10 - Pending, Rush Hour Delivery
 *
 * Status: pending
 * Priority: urgent
 * Route: Navotas to Manila (during rush hour)
 */
export const testShipment10: Doc<'shipments'> = {
  _id: 'ship_test_010' as Id<'shipments'>,
  companyId: 'comp_test_fleet_001' as Id<'companies'>,
  customerId: 'customer_test_010' as Id<'customers'>,
  driverId: undefined,
  status: 'pending',
  priority: 'urgent',
  pickup: {
    address: 'Navotas Fish Port Complex, Navotas City',
    coordinates: { lat: 14.6549, lng: 120.9485 },
    timeWindow: createTimeWindow(0, 1), // 9 AM - 10 AM (rush hour)
  },
  delivery: {
    address: 'Divisoria Market, Manila',
    coordinates: { lat: 14.5995, lng: 120.9842 },
    timeWindow: createTimeWindow(1, 2), // 10 AM - 11 AM
    instructions: 'URGENT: Perishable goods. Priority delivery.',
  },
  package: {
    weight: 25.0,
    dimensions: { l: 60, w: 40, h: 35 },
    description: 'Fresh Seafood - Perishable',
  },
  podId: undefined,
  podSignature: undefined,
  podTimestamp: undefined,
  podLocation: undefined,
  aiMetadata: undefined,
  createdAt: Date.now() - 45 * 60 * 1000, // 45 minutes ago
  updatedAt: Date.now() - 5 * 60 * 1000, // 5 minutes ago
};

/**
 * All test shipments array
 */
export const allTestShipments = [
  testShipment1,
  testShipment2,
  testShipment3,
  testShipment4,
  testShipment5,
  testShipment6,
  testShipment7,
  testShipment8,
  testShipment9,
  testShipment10,
];

/**
 * Shipments by status
 */
export const testShipmentsByStatus = {
  pending: [testShipment1, testShipment2, testShipment6, testShipment7, testShipment10],
  in_transit: [testShipment3, testShipment8],
  delivered: [testShipment4],
  failed: [testShipment5],
  cancelled: [testShipment9],
};

/**
 * Shipments by priority
 */
export const testShipmentsByPriority = {
  urgent: [testShipment2, testShipment10],
  high: [testShipment5, testShipment6],
  normal: [testShipment1, testShipment3, testShipment4, testShipment8],
  low: [testShipment7],
};

/**
 * Shipments assigned by AI
 */
export const aiAssignedShipments = [testShipment3, testShipment5, testShipment8];

/**
 * Shipments with POD submitted
 */
export const shipmentsWithPOD = [testShipment4];

/**
 * Unassigned shipments (awaiting driver)
 */
export const unassignedShipments = [testShipment1, testShipment2, testShipment6, testShipment7, testShipment10];

/**
 * Get shipments by status
 * @param status - The status to filter by
 */
export function getTestShipmentsByStatus(status: string): Doc<'shipments'>[] {
  return allTestShipments.filter((shipment) => shipment.status === status);
}

/**
 * Get shipments by priority
 * @param priority - The priority to filter by
 */
export function getTestShipmentsByPriority(priority: string): Doc<'shipments'>[] {
  return allTestShipments.filter((shipment) => shipment.priority === priority);
}

/**
 * Get shipment by ID
 * @param shipmentId - The shipment ID to find
 */
export function getTestShipmentById(shipmentId: string): Doc<'shipments'> | undefined {
  return allTestShipments.find((shipment) => shipment._id === shipmentId);
}

/**
 * Get shipments by customer ID
 * @param customerId - The customer ID to filter by
 */
export function getTestShipmentsByCustomer(customerId: string): Doc<'shipments'>[] {
  return allTestShipments.filter((shipment) => shipment.customerId === customerId);
}

/**
 * Get shipments by driver ID
 * @param driverId - The driver ID to filter by
 */
export function getTestShipmentsByDriver(driverId: string): Doc<'shipments'>[] {
  return allTestShipments.filter((shipment) => shipment.driverId === driverId);
}

/**
 * Get heavy shipments (weight > 50 kg)
 */
export function getHeavyTestShipments(): Doc<'shipments'>[] {
  return allTestShipments.filter((shipment) => shipment.package.weight > 50);
}

/**
 * Get urgent shipments (priority: urgent)
 */
export function getUrgentTestShipments(): Doc<'shipments'>[] {
  return allTestShipments.filter((shipment) => shipment.priority === 'urgent');
}
