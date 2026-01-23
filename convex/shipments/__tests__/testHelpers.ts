/**
 * NEXUS Fleet Management Platform
 *
 * Test Helpers: Shipment Module
 *
 * Shared test utilities and context factories for shipment tests.
 * Avoids duplication across test files.
 *
 * @module convex/shipments/__tests__/testHelpers
 */

import { vi } from 'vitest';
import type { Id } from '../../_generated/dataModel';
import {
  mockConvexContext,
  createTestCompany,
  createTestShipment,
  createTestDriver,
  MANILA_LOCATIONS,
} from '../../__tests__/testHelpers';

// ===== MOCK DATA =====

export const mockCompany = createTestCompany({
  _id: 'comp_test_company' as Id<'companies'>,
  name: 'Test Fleet Corp',
});

export const mockManager = {
  userId: 'user_manager_123',
  role: 'manager' as const,
  companyId: mockCompany._id,
  name: 'Manager User',
  email: 'manager@test.com',
};

export const mockDriver = createTestDriver({
  _id: 'driver_active_123' as Id<'drivers'>,
  companyId: mockCompany._id,
  name: 'Juan Dela Cruz',
  userId: 'user_driver_123',
  status: 'active',
  currentLocation: {
    lat: MANILA_LOCATIONS.makati.lat,
    lng: MANILA_LOCATIONS.makati.lng,
    timestamp: Date.now(),
    accuracy: 10,
  },
});

export const inactiveDriver = createTestDriver({
  _id: 'driver_inactive_456' as Id<'drivers'>,
  companyId: mockCompany._id,
  name: 'Inactive Driver',
  userId: 'user_driver_456',
  status: 'inactive',
});

export const otherCompanyDriver = createTestDriver({
  _id: 'driver_other_789' as Id<'drivers'>,
  companyId: 'comp_other_company' as Id<'companies'>,
  name: 'Other Company Driver',
  status: 'active',
});

export const mockShipment = createTestShipment({
  _id: 'ship_pending_001' as Id<'shipments'>,
  companyId: mockCompany._id,
  status: 'pending',
  trackingNumber: 'NXS-2024-001',
  delivery: {
    address: '789 Commerce St, Ortigas Center, Pasig',
    coordinates: MANILA_LOCATIONS.quezon_city,
    timeWindow: {
      start: Date.now() + 3600000,
      end: Date.now() + 7200000,
    },
    instructions: 'Leave at door',
  },
  package: {
    weight: 5.5,
    dimensions: { l: 30, w: 20, h: 15 },
    description: 'Test package',
  },
});

export const assignedShipment = createTestShipment({
  _id: 'ship_assigned_001' as Id<'shipments'>,
  companyId: mockCompany._id,
  status: 'assigned',
  driverId: mockDriver._id,
  trackingNumber: 'NXS-2024-002',
  delivery: {
    address: '789 Commerce St, Ortigas Center, Pasig',
    coordinates: MANILA_LOCATIONS.quezon_city,
    timeWindow: {
      start: Date.now() + 3600000,
      end: Date.now() + 7200000,
    },
    instructions: 'Leave at door',
  },
  package: {
    weight: 5.5,
    dimensions: { l: 30, w: 20, h: 15 },
    description: 'Test package',
  },
});

export const inTransitShipment = createTestShipment({
  _id: 'ship_intransit_001' as Id<'shipments'>,
  companyId: mockCompany._id,
  status: 'in_transit',
  driverId: mockDriver._id,
  trackingNumber: 'NXS-2024-003',
  delivery: {
    address: '789 Commerce St, Ortigas Center, Pasig',
    coordinates: MANILA_LOCATIONS.quezon_city,
    timeWindow: {
      start: Date.now() + 3600000,
      end: Date.now() + 7200000,
    },
    instructions: 'Leave at door',
  },
  package: {
    weight: 5.5,
    dimensions: { l: 30, w: 20, h: 15 },
    description: 'Test package',
  },
});

// ===== TEST CONTEXT FACTORIES =====

/**
 * Creates a mock Convex context for shipment tests
 * @param overrides - Optional context overrides
 * @returns Mock context configured for shipment operations
 */
export function createShipmentTestContext(overrides: Record<string, unknown> = {}) {
  const context = mockConvexContext(overrides);

  // Setup auth for manager by default
  context.auth.getUserIdentity.mockResolvedValue({
    subject: mockManager.userId,
    name: mockManager.name,
    email: mockManager.email,
  });

  // Setup query returns for auth and shipments
  context.runQuery.mockImplementation((name: string, args: Record<string, unknown>) => {
    if (name === 'users:getProfile') {
      return Promise.resolve({
        _id: 'user_test',
        userId: mockManager.userId,
        role: mockManager.role,
        companyId: mockManager.companyId,
      });
    }
    if (name === 'drivers:getByUserId') {
      if (args?.userId === 'user_driver_123') {
        return Promise.resolve(mockDriver);
      }
    }
    // Handle shipments:get query (used by requireCompanyShipment)
    if (name === 'shipments:get') {
      const id = args?.id as string;
      if (id === mockShipment._id.toString() || id === mockShipment._id) {
        return Promise.resolve(mockShipment);
      }
      if (id === assignedShipment._id.toString() || id === assignedShipment._id) {
        return Promise.resolve(assignedShipment);
      }
      if (id === inTransitShipment._id.toString() || id === inTransitShipment._id) {
        return Promise.resolve(inTransitShipment);
      }
    }
    return Promise.resolve(null);
  });

  // Setup db.get for entity retrieval
  context.db.get.mockImplementation((id: string) => {
    if (id === mockShipment._id.toString()) {
      return Promise.resolve(mockShipment);
    }
    if (id === assignedShipment._id.toString()) {
      return Promise.resolve(assignedShipment);
    }
    if (id === inTransitShipment._id.toString()) {
      return Promise.resolve(inTransitShipment);
    }
    if (id === mockDriver._id.toString()) {
      return Promise.resolve(mockDriver);
    }
    if (id === inactiveDriver._id.toString()) {
      return Promise.resolve(inactiveDriver);
    }
    if (id === otherCompanyDriver._id.toString()) {
      return Promise.resolve(otherCompanyDriver);
    }
    return Promise.resolve(null);
  });

  // Setup db.insert to return IDs
  context.db.insert.mockImplementation((table: string) => {
    if (table === 'shipments') {
      return Promise.resolve('ship_new_001' as Id<'shipments'>);
    }
    return Promise.resolve('new_id' as Id<'any'>);
  });

  // Setup db.patch for updates
  context.db.patch.mockResolvedValue(undefined);

  // Setup basic db.query mock for shipment queries
  const createBasicQueryChain = () => {
    const chain: any = {};
    chain.eq = vi.fn().mockReturnValue(chain);
    chain.field = vi.fn().mockReturnValue(chain);
    chain.filter = vi.fn().mockReturnValue(chain);
    chain.order = vi.fn().mockReturnValue(chain);
    chain.collect = vi.fn().mockResolvedValue([]);
    chain.take = vi.fn().mockResolvedValue([]);
    chain.first = vi.fn().mockResolvedValue(null);
    chain.gte = vi.fn().mockReturnValue(chain);
    chain.lte = vi.fn().mockReturnValue(chain);
    return chain;
  };

  const basicQueryChain = createBasicQueryChain();

  context.db.query.mockReturnValue({
    withIndex: vi.fn().mockImplementation((indexName: string, cb: (q: any) => any) => {
      cb(basicQueryChain);
      return basicQueryChain;
    }),
  });

  // Setup runMutation for audit logs and exceptions
  context.runMutation.mockResolvedValue(undefined);

  return context;
}

/**
 * Creates a mock context with driver authentication
 * @param driverId - The driver ID to authenticate as
 * @returns Mock context with driver auth
 */
export function createDriverTestContext(driverId: Id<'drivers'> = mockDriver._id) {
  const context = createShipmentTestContext();

  context.auth.getUserIdentity.mockResolvedValue({
    subject: 'user_driver_123',
    name: mockDriver.name,
    email: 'driver@test.com',
  });

  // Setup db.query mock for driver context
  const createQueryChain = () => {
    const chain: any = {};
    chain.eq = vi.fn().mockReturnValue(chain);
    chain.field = vi.fn().mockReturnValue(chain);
    chain.filter = vi.fn().mockReturnValue(chain);
    chain.order = vi.fn().mockReturnValue(chain);
    chain.collect = vi.fn().mockResolvedValue([]);
    chain.take = vi.fn().mockResolvedValue([]);
    chain.first = vi.fn().mockResolvedValue(null);
    chain.gte = vi.fn().mockReturnValue(chain);
    chain.lte = vi.fn().mockReturnValue(chain);
    return chain;
  };

  const mockQueryBuilder = createQueryChain();

  context.db.query.mockReturnValue({
    withIndex: vi.fn().mockImplementation((indexName: string, cb: (q: any) => any) => {
      cb(mockQueryBuilder);
      return mockQueryBuilder;
    }),
  });

  context.runQuery.mockImplementation((name: string, args: Record<string, unknown>) => {
    if (name === 'users:getProfile') {
      return Promise.resolve({
        _id: 'user_test',
        userId: 'user_driver_123',
        role: 'driver',
        companyId: mockCompany._id,
      });
    }
    if (name === 'drivers:getByUserId') {
      return Promise.resolve({
        _id: driverId,
        userId: 'user_driver_123',
      });
    }
    // Handle shipments:get query (used by requireCompanyShipment)
    if (name === 'shipments:get') {
      const id = args?.id as string;
      if (id === mockShipment._id.toString() || id === mockShipment._id) {
        return Promise.resolve(mockShipment);
      }
      if (id === assignedShipment._id.toString() || id === assignedShipment._id) {
        return Promise.resolve(assignedShipment);
      }
      if (id === inTransitShipment._id.toString() || id === inTransitShipment._id) {
        return Promise.resolve(inTransitShipment);
      }
    }
    return Promise.resolve(null);
  });

  return context;
}

/**
 * Creates a mock context for query tests with pre-populated data
 * @param shipments - Array of shipments to return from queries
 * @returns Mock context for query testing
 */
export function createQueryTestContext(shipments: unknown[] = []) {
  const context = createShipmentTestContext();

  // Create expression builder for filter callbacks (has eq, field, etc.)
  const expressionBuilder: any = {
    eq: vi.fn().mockReturnValue({}),
    field: vi.fn().mockReturnValue({}),
    gte: vi.fn().mockReturnValue({}),
    lte: vi.fn().mockReturnValue({}),
  };

  // Setup query builder mock with proper chaining
  const createQueryChain = () => {
    // Use lazy initialization to avoid temporal dead zone
    const chain: any = {};
    chain.eq = vi.fn().mockReturnValue(chain);
    chain.field = vi.fn().mockReturnValue(chain);
    // Filter receives a callback that gets the expression builder, returns chain for further chaining
    chain.filter = vi.fn().mockImplementation((cb: (q: any) => any) => {
      cb(expressionBuilder);
      return chain;
    });
    chain.order = vi.fn().mockReturnValue(chain);
    chain.take = vi.fn().mockResolvedValue(shipments);
    chain.collect = vi.fn().mockResolvedValue(shipments);
    chain.first = vi.fn().mockResolvedValue(shipments[0] || null);
    chain.unique = vi.fn().mockResolvedValue(shipments[0] || null);
    // Add gte and lte for date range queries on chain level
    chain.gte = vi.fn().mockReturnValue(chain);
    chain.lte = vi.fn().mockReturnValue(chain);
    return chain;
  };

  const mockQueryBuilder = createQueryChain();

  context.db.query.mockReturnValue({
    withIndex: vi.fn().mockImplementation((indexName: string, cb: (q: any) => any) => {
      // Execute the callback with the query chain
      cb(mockQueryBuilder);
      return mockQueryBuilder;
    }),
  });

  return context;
}
