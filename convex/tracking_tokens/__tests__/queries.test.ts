/**
 * NEXUS Fleet Management Platform
 *
 * Tracking Tokens - Query Tests (TDD Phase 1: RED)
 *
 * Test suite for tracking token query functions.
 * These tests verify:
 * - Public tracking lookup (no auth)
 * - Partner tracking lookup (API key auth)
 * - Token validation and expiration
 * - Company-scoped token listing
 *
 * @module convex/tracking_tokens/__tests__/queries.test
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

import type { Doc, Id } from '../../_generated/dataModel';
import {
  mockConvexContext,
  createTestCompany,
  createTestShipment,
  createTestCustomer,
  createTestDriver,
  createTestVehicle,
  MANILA_LOCATIONS,
} from '../../__tests__/testHelpers';
import { createTestTrackingToken, createQueryChain } from './testHelpers';

import { publicTracking, partnerTracking } from '../publicTracking';
import { listByCompany, getByShipment } from '../generate';

// ===== TESTS =====

describe('Tracking Tokens Queries - publicTracking', () => {
  let mockCtx: MockConvexContext;
  let company: Doc<'companies'>;
  let shipment: Doc<'shipments'>;
  let customer: Doc<'customers'>;
  let trackingToken: Doc<'tracking_tokens'>;

  beforeEach(() => {
    company = createTestCompany();
    customer = createTestCustomer({ companyId: company._id });
    shipment = createTestShipment({
      companyId: company._id,
      customerId: customer._id,
      status: 'in_transit',
      delivery: {
        address: '123 Main St, Makati, Metro Manila',
        coordinates: MANILA_LOCATIONS.makati,
        timeWindow: {
          start: Date.now() + 60 * 60 * 1000,
          end: Date.now() + 2 * 60 * 60 * 1000,
        },
        instructions: 'Leave with guard',
      },
      pickedUpAt: Date.now() - 30 * 60 * 1000,
    });
    trackingToken = createTestTrackingToken({
      companyId: company._id,
      shipmentId: shipment._id,
      token: 'NXS-TEST1234',
    });

    mockCtx = mockConvexContext();
  });

  describe('Successful Tracking Lookup', () => {
    it('should return shipment status for valid tracking token', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        if (id === shipment.customerId) return Promise.resolve(customer);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        token: 'NXS-TEST1234',
      });

      expect(result).toMatchObject({
        trackingNumber: 'NXS-TEST1234',
        status: 'in_transit',
      });
      expect(result).toHaveProperty('statusDescription');
      expect(result).toHaveProperty('timeline');
      expect(result).toHaveProperty('currentLocation');
    });

    it('should include bilingual status description', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        if (id === shipment.customerId) return Promise.resolve(customer);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        token: 'NXS-TEST1234',
      });

      expect(result.statusDescription).toContain('/');
      expect(result.statusDescription).toContain('Package is on the way');
      expect(result.statusDescription).toContain('Nasa daan ang padala');
    });

    it('should build timeline from shipment timestamps', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      const deliveredShipment = createTestShipment({
        companyId: company._id,
        customerId: customer._id,
        status: 'delivered',
        pickedUpAt: Date.now() - 2 * 60 * 60 * 1000,
        deliveredAt: Date.now() - 30 * 60 * 1000,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(deliveredShipment);
        if (id === deliveredShipment.customerId) return Promise.resolve(customer);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        token: 'NXS-TEST1234',
      });

      expect(result.timeline).toBeInstanceOf(Array);
      expect(result.timeline.length).toBeGreaterThanOrEqual(2);
      expect(result.timeline.some((t: any) => t.status === 'picked_up')).toBe(true);
    });

    it('should include POD info when delivered', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      const deliveredShipment = createTestShipment({
        companyId: company._id,
        customerId: customer._id,
        status: 'delivered',
        deliveredAt: Date.now() - 30 * 60 * 1000,
        podId: 'pod_photo_id' as Id<'_storage'>,
        podSignature: 'Juan Dela Cruz',
        podTimestamp: Date.now() - 30 * 60 * 1000,
        podLocation: MANILA_LOCATIONS.makati,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(deliveredShipment);
        if (id === deliveredShipment.customerId) return Promise.resolve(customer);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        token: 'NXS-TEST1234',
      });

      expect(result.proofOfDelivery).not.toBeNull();
      expect(result.proofOfDelivery?.signature).toBe(true);
      expect(result.proofOfDelivery?.photoUrl).toBe('/api/v1/pod/' + deliveredShipment._id);
    });

    it('should update lastAccessedAt timestamp', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        if (id === shipment.customerId) return Promise.resolve(customer);
        return Promise.resolve(null);
      });

      await queryDef.handler(mockCtx, {
        token: 'NXS-TEST1234',
      });

      expect(mockCtx.db.patch).toHaveBeenCalledWith(
        trackingToken._id,
        expect.objectContaining({
          lastAccessedAt: expect.any(Number),
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should throw error for invalid tracking token', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain<Doc<'tracking_tokens'>>([])
      );

      await expect(
        queryDef.handler(mockCtx, { token: 'NXS-INVALID' })
      ).rejects.toThrow('not found');
    });

    it('should throw error for inactive tracking token', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      const inactiveToken = createTestTrackingToken({
        active: false,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([inactiveToken])
      );

      await expect(
        queryDef.handler(mockCtx, { token: 'NXS-INACTIVE' })
      ).rejects.toThrow('deactivated');
    });

    it('should throw error for expired tracking token', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      const expiredToken = createTestTrackingToken({
        expiresAt: Date.now() - 60 * 60 * 1000, // Expired 1 hour ago
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([expiredToken])
      );

      await expect(
        queryDef.handler(mockCtx, { token: 'NXS-EXPIRED' })
      ).rejects.toThrow('expired');
    });

    it('should throw error when shipment not found', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      const orphanedToken = createTestTrackingToken({
        shipmentId: 'ship_orphaned' as Id<'shipments'>,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([orphanedToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === orphanedToken._id) return Promise.resolve(orphanedToken);
        return Promise.resolve(null); // Shipment not found
      });

      await expect(
        queryDef.handler(mockCtx, { token: 'NXS-ORPHAN' })
      ).rejects.toThrow('not found');
    });
  });

  describe('Current Location Extraction', () => {
    it('should extract city and province from customer address', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      const makatiCustomer = createTestCustomer({
        defaultAddress: {
          street: '123 Ayala Ave',
          city: 'Makati, Metro Manila',
          coordinates: MANILA_LOCATIONS.makati,
        },
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        if (id === shipment.customerId) return Promise.resolve(makatiCustomer);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        token: 'NXS-TEST1234',
      });

      expect(result.currentLocation).not.toBeNull();
      expect(result.currentLocation).toHaveProperty('city');
      expect(result.currentLocation).toHaveProperty('province');
    });

    it('should return null currentLocation when customer not found', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        return Promise.resolve(null); // Customer not found
      });

      const result = await queryDef.handler(mockCtx, {
        token: 'NXS-TEST1234',
      });

      expect(result.currentLocation).toBeNull();
    });
  });

  describe('Estimated Delivery', () => {
    it('should return deliveredAt when status is delivered', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      const deliveredShipment = createTestShipment({
        companyId: company._id,
        customerId: customer._id,
        status: 'delivered',
        deliveredAt: Date.now() - 30 * 60 * 1000,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(deliveredShipment);
        if (id === deliveredShipment.customerId) return Promise.resolve(customer);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        token: 'NXS-TEST1234',
      });

      expect(result.estimatedDelivery).toBe(deliveredShipment.deliveredAt);
    });

    it('should return delivery time window end when not delivered', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        if (id === shipment.customerId) return Promise.resolve(customer);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        token: 'NXS-TEST1234',
      });

      // Use the actual shipment's delivery time window as expected value
      const expectedDelivery = shipment.delivery?.timeWindow?.end;
      expect(result.estimatedDelivery).toBe(expectedDelivery);
    });

    it('should return null when no delivery time window', async () => {
      const queryDef = publicTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { token: string }) => Promise<unknown>;
      };

      const shipmentNoWindow = createTestShipment({
        companyId: company._id,
        customerId: customer._id,
        delivery: undefined as any,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipmentNoWindow);
        if (id === shipmentNoWindow.customerId) return Promise.resolve(customer);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        token: 'NXS-TEST1234',
      });

      expect(result.estimatedDelivery).toBeNull();
    });
  });
});

describe('Tracking Tokens Queries - partnerTracking', () => {
  let mockCtx: MockConvexContext;
  let company: Doc<'companies'>;
  let shipment: Doc<'shipments'>;
  let customer: Doc<'customers'>;
  let driver: Doc<'drivers'>;
  let vehicle: Doc<'vehicles'>;
  let trackingToken: Doc<'tracking_tokens'>;

  beforeEach(() => {
    company = createTestCompany();
    customer = createTestCustomer({ companyId: company._id });
    vehicle = createTestVehicle({ companyId: company._id });
    driver = createTestDriver({
      companyId: company._id,
      assignedVehicleId: vehicle._id,
    });
    shipment = createTestShipment({
      companyId: company._id,
      customerId: customer._id,
      driverId: driver._id,
      status: 'in_transit',
    });
    trackingToken = createTestTrackingToken({
      companyId: company._id,
      shipmentId: shipment._id,
    });

    mockCtx = mockConvexContext();
  });

  describe('Extended Data Return', () => {
    it('should return customer name and address', async () => {
      const queryDef = partnerTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { trackingNumber: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        if (id === shipment.customerId) return Promise.resolve(customer);
        if (id === shipment.driverId) return Promise.resolve(driver);
        if (id === driver.assignedVehicleId) return Promise.resolve(vehicle);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        trackingNumber: 'NXS-TEST1234',
      });

      expect(result).toHaveProperty('customerName', customer.name);
      expect(result).toHaveProperty('deliveryAddress', shipment.delivery?.address);
    });

    it('should return masked phone number (last 4 digits only)', async () => {
      const queryDef = partnerTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { trackingNumber: string }) => Promise<unknown>;
      };

      const customerWithPhone = createTestCustomer({
        phone: '+639123456789',
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        if (id === shipment.customerId) return Promise.resolve(customerWithPhone);
        if (id === shipment.driverId) return Promise.resolve(driver);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        trackingNumber: 'NXS-TEST1234',
      });

      expect(result.customerPhone).toBe('***-***-6789');
    });

    it('should return driver info with masked phone', async () => {
      const queryDef = partnerTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { trackingNumber: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        if (id === shipment.customerId) return Promise.resolve(customer);
        if (id === shipment.driverId) return Promise.resolve(driver);
        if (id === driver.assignedVehicleId) return Promise.resolve(vehicle);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        trackingNumber: 'NXS-TEST1234',
      });

      expect(result.driver).not.toBeNull();
      expect(result.driver).toHaveProperty('name', driver.name);
      expect(result.driver?.phone).toMatch(/^\*{3}-\*{3}-\d{4}$/);
    });

    it('should return vehicle info', async () => {
      const queryDef = partnerTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { trackingNumber: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        if (id === shipment.customerId) return Promise.resolve(customer);
        if (id === shipment.driverId) return Promise.resolve(driver);
        if (id === driver.assignedVehicleId) return Promise.resolve(vehicle);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        trackingNumber: 'NXS-TEST1234',
      });

      expect(result.vehicle).not.toBeNull();
      expect(result.vehicle).toHaveProperty('plateNumber', vehicle.plateNumber);
      expect(result.vehicle).toHaveProperty('type', vehicle.type);
    });

    it('should return items array with package details', async () => {
      const queryDef = partnerTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { trackingNumber: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipment);
        if (id === shipment.customerId) return Promise.resolve(customer);
        if (id === shipment.driverId) return Promise.resolve(driver);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        trackingNumber: 'NXS-TEST1234',
      });

      expect(result.items).toBeInstanceOf(Array);
      expect(result.items).toHaveLength(1);
      expect(result.items[0]).toHaveProperty('description', shipment.package?.description);
      expect(result.items[0]).toHaveProperty('weight', shipment.package?.weight);
    });

    it('should return null driver when not assigned', async () => {
      const queryDef = partnerTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { trackingNumber: string }) => Promise<unknown>;
      };

      const unassignedShipment = createTestShipment({
        companyId: company._id,
        customerId: customer._id,
        driverId: undefined,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(unassignedShipment);
        if (id === unassignedShipment.customerId) return Promise.resolve(customer);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        trackingNumber: 'NXS-TEST1234',
      });

      expect(result.driver).toBeNull();
      expect(result.vehicle).toBeNull();
    });

    it('should return null vehicle when driver has none assigned', async () => {
      const queryDef = partnerTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { trackingNumber: string }) => Promise<unknown>;
      };

      const driverNoVehicle = createTestDriver({
        assignedVehicleId: undefined,
      });

      const shipmentWithDriver = createTestShipment({
        companyId: company._id,
        customerId: customer._id,
        driverId: driverNoVehicle._id,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([trackingToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === trackingToken._id) return Promise.resolve(trackingToken);
        if (id === trackingToken.shipmentId) return Promise.resolve(shipmentWithDriver);
        if (id === shipmentWithDriver.customerId) return Promise.resolve(customer);
        if (id === shipmentWithDriver.driverId) return Promise.resolve(driverNoVehicle);
        return Promise.resolve(null);
      });

      const result = await queryDef.handler(mockCtx, {
        trackingNumber: 'NXS-TEST1234',
      });

      expect(result.driver).not.toBeNull();
      expect(result.vehicle).toBeNull();
    });
  });

  describe('Error Handling', () => {
    it('should throw error for invalid tracking number', async () => {
      const queryDef = partnerTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { trackingNumber: string }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain<Doc<'tracking_tokens'>>([])
      );

      await expect(
        queryDef.handler(mockCtx, { trackingNumber: 'NXS-INVALID' })
      ).rejects.toThrow('not found');
    });

    it('should throw error when shipment not found', async () => {
      const queryDef = partnerTracking as unknown as {
        handler: (ctx: MockConvexContext, args: { trackingNumber: string }) => Promise<unknown>;
      };

      const orphanedToken = createTestTrackingToken({
        shipmentId: 'ship_orphaned' as Id<'shipments'>,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([orphanedToken])
      );
      mockCtx.db.get.mockImplementation((id) => {
        if (id === orphanedToken._id) return Promise.resolve(orphanedToken);
        return Promise.resolve(null);
      });

      await expect(
        queryDef.handler(mockCtx, { trackingNumber: 'NXS-ORPHAN' })
      ).rejects.toThrow('not found');
    });
  });
});

describe('Tracking Tokens Queries - listByCompany', () => {
  let mockCtx: MockConvexContext;
  let company: Doc<'companies'>;

  beforeEach(() => {
    company = createTestCompany();
    mockCtx = mockConvexContext();
  });

  describe('List Active Tokens', () => {
    it('should return only active tokens by default', async () => {
      const queryDef = listByCompany as unknown as {
        handler: (ctx: MockConvexContext, args: { companyId: Id<'companies'> }) => Promise<unknown>;
      };

      const activeToken = createTestTrackingToken({
        companyId: company._id,
        active: true,
      });
      const inactiveToken = createTestTrackingToken({
        companyId: company._id,
        active: false,
        _id: 'token_inactive' as Id<'tracking_tokens'>,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([activeToken, inactiveToken])
      );

      const result = await queryDef.handler(mockCtx, {
        companyId: company._id,
      });

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        _id: activeToken._id,
        active: true,
      });
    });

    it('should include inactive tokens when requested', async () => {
      const queryDef = listByCompany as unknown as {
        handler: (ctx: MockConvexContext, args: { companyId: Id<'companies'>; includeInactive: boolean }) => Promise<unknown>;
      };

      const activeToken = createTestTrackingToken({
        companyId: company._id,
        active: true,
      });
      const inactiveToken = createTestTrackingToken({
        companyId: company._id,
        active: false,
        _id: 'token_inactive' as Id<'tracking_tokens'>,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([activeToken, inactiveToken])
      );

      const result = await queryDef.handler(mockCtx, {
        companyId: company._id,
        includeInactive: true,
      });

      expect(result).toHaveLength(2);
    });

    it('should return empty array when no tokens exist', async () => {
      const queryDef = listByCompany as unknown as {
        handler: (ctx: MockConvexContext, args: { companyId: Id<'companies'> }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain<Doc<'tracking_tokens'>>([])
      );

      const result = await queryDef.handler(mockCtx, {
        companyId: company._id,
      });

      expect(result).toHaveLength(0);
    });
  });
});

describe('Tracking Tokens Queries - getByShipment', () => {
  let mockCtx: MockConvexContext;
  let company: Doc<'companies'>;
  let shipment: Doc<'shipments'>;

  beforeEach(() => {
    company = createTestCompany();
    shipment = createTestShipment({ companyId: company._id });
    mockCtx = mockConvexContext();
  });

  describe('Get Token by Shipment', () => {
    it('should return active token for shipment', async () => {
      const queryDef = getByShipment as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'> }) => Promise<unknown>;
      };

      const activeToken = createTestTrackingToken({
        shipmentId: shipment._id,
        companyId: company._id,
        active: true,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([activeToken])
      );

      const result = await queryDef.handler(mockCtx, {
        shipmentId: shipment._id,
      });

      expect(result).not.toBeNull();
      expect(result).toMatchObject({
        _id: activeToken._id,
        token: activeToken.token,
        active: true,
      });
    });

    it('should return first token if none are active', async () => {
      const queryDef = getByShipment as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'> }) => Promise<unknown>;
      };

      const inactiveToken = createTestTrackingToken({
        shipmentId: shipment._id,
        companyId: company._id,
        active: false,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([inactiveToken])
      );

      const result = await queryDef.handler(mockCtx, {
        shipmentId: shipment._id,
      });

      expect(result).not.toBeNull();
      expect(result?.active).toBe(false);
    });

    it('should prefer active token over inactive ones', async () => {
      const queryDef = getByShipment as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'> }) => Promise<unknown>;
      };

      const activeToken = createTestTrackingToken({
        shipmentId: shipment._id,
        companyId: company._id,
        active: true,
        _id: 'token_active' as Id<'tracking_tokens'>,
      });
      const inactiveToken = createTestTrackingToken({
        shipmentId: shipment._id,
        companyId: company._id,
        active: false,
        _id: 'token_inactive' as Id<'tracking_tokens'>,
      });

      mockCtx.db.query.mockReturnValue(
        createQueryChain([inactiveToken, activeToken])
      );

      const result = await queryDef.handler(mockCtx, {
        shipmentId: shipment._id,
      });

      expect(result?.active).toBe(true);
      expect(result?._id).toBe(activeToken._id);
    });

    it('should return null when no tokens exist for shipment', async () => {
      const queryDef = getByShipment as unknown as {
        handler: (ctx: MockConvexContext, args: { shipmentId: Id<'shipments'> }) => Promise<unknown>;
      };

      mockCtx.db.query.mockReturnValue(
        createQueryChain<Doc<'tracking_tokens'>>([])
      );

      const result = await queryDef.handler(mockCtx, {
        shipmentId: shipment._id,
      });

      expect(result).toBeNull();
    });
  });
});
