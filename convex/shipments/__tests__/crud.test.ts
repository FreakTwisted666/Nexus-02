/**
 * NEXUS Fleet Management Platform
 *
 * Test Suite: Shipment CRUD Operations
 *
 * Tests for shipment creation, updates, and status management.
 * Covers:
 * - createShipment mutation
 * - updateShipment mutation
 * - updateStatus mutation
 * - deleteShipment mutation
 * - State transitions and validation
 *
 * @module convex/shipments/__tests__/crud.test
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Doc, Id } from '../../_generated/dataModel';
import {
  mockConvexContext,
  createTestCompany,
  createTestShipment,
  createTestDriver,
  clearTestData,
  getDefaultTimeWindow,
  MANILA_LOCATIONS,
} from '../../__tests__/testHelpers';
import createShipment from '../mutations/create';
import updateShipment from '../mutations/update';
import updateStatus from '../mutations/updateStatus';

// ===== MOCK DATA SETUP =====

const mockCompany = createTestCompany({
  _id: 'comp_test_company' as Id<'companies'>,
  name: 'Test Fleet Corp',
});

const mockManager = {
  userId: 'user_manager_123',
  role: 'manager' as const,
  companyId: mockCompany._id,
  name: 'Manager User',
  email: 'manager@test.com',
};

const mockDriver = createTestDriver({
  _id: 'driver_test_123' as Id<'drivers'>,
  companyId: mockCompany._id,
  name: 'Test Driver',
  userId: 'user_driver_123',
  status: 'active',
});

const mockShipment = createTestShipment({
  _id: 'ship_test_001' as Id<'shipments'>,
  companyId: mockCompany._id,
  status: 'pending',
  trackingNumber: 'NXS-2024-001',
});

// ===== TEST CONTEXT SETUP =====

function createTestContext() {
  const context = mockConvexContext();

  // Setup auth for manager
  context.auth.getUserIdentity.mockResolvedValue({
    subject: mockManager.userId,
    name: mockManager.name,
    email: mockManager.email,
  });

  // Setup query returns
  context.runQuery.mockImplementation((name: string) => {
    if (name === 'users:getProfile') {
      return Promise.resolve({
        _id: 'user_test',
        userId: mockManager.userId,
        role: mockManager.role,
        companyId: mockManager.companyId,
      });
    }
    return Promise.resolve(null);
  });

  // Setup db.get for shipment retrieval
  context.db.get.mockImplementation((id: string) => {
    if (id === mockShipment._id.toString()) {
      return Promise.resolve(mockShipment);
    }
    if (id === mockDriver._id.toString()) {
      return Promise.resolve(mockDriver);
    }
    return Promise.resolve(null);
  });

  // Setup db.insert to return IDs
  context.db.insert.mockImplementation((table: string, data: unknown) => {
    if (table === 'shipments') {
      return Promise.resolve('ship_new_001' as Id<'shipments'>);
    }
    return Promise.resolve('new_id' as Id<'any'>);
  });

  // Setup db.patch for updates
  context.db.patch.mockResolvedValue(undefined);

  // Setup runMutation for audit logs
  context.runMutation.mockResolvedValue(undefined);

  return context;
}

// ===== TEST SUITES =====

describe('Shipment CRUD Operations', () => {
  let context: ReturnType<typeof createTestContext>;

  beforeEach(() => {
    context = createTestContext();
  });

  describe('createShipment', () => {
    const validShipmentData = {
      trackingNumber: 'NXS-2024-001',
      customerName: 'Juan Dela Cruz',
      customerPhone: '+639123456789',
      pickupAddress: '123 Market Street, Manila',
      pickupCoordinates: MANILA_LOCATIONS.manila,
      deliveryAddress: '456 Avenue A, Quezon City',
      deliveryCoordinates: MANILA_LOCATIONS.quezon_city,
      pickupTimeWindow: getDefaultTimeWindow(),
      deliveryTimeWindow: {
        start: getDefaultTimeWindow().start + 2 * 60 * 60 * 1000,
        end: getDefaultTimeWindow().end + 2 * 60 * 60 * 1000,
      },
      packageDetails: {
        weight: 5.2,
        dimensions: { length: 30, width: 20, height: 15 },
        description: 'Electronics package',
        requiresSignature: true,
      },
      priority: 'normal' as const,
    };

    it('should create a shipment with valid data', async () => {
      const shipmentId = await createShipment(
        context as any,
        validShipmentData
      );

      expect(shipmentId).toBe('ship_new_001');
      expect(context.db.insert).toHaveBeenCalledWith(
        'shipments',
        expect.objectContaining({
          companyId: mockCompany._id,
          trackingNumber: 'NXS-2024-001',
          status: 'pending',
          customerName: 'Juan Dela Cruz',
          driverId: undefined,
        })
      );
      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'shipment.created',
        })
      );
    });

    it('should validate coordinates are within Philippines bounds', async () => {
      const invalidData = {
        ...validShipmentData,
        pickupCoordinates: { lat: 40.7128, lng: -74.0060 }, // New York
      };

      await expect(
        createShipment(context as any, invalidData)
      ).rejects.toThrow('Invalid coordinates: Coordinates must be within Philippines bounds');
    });

    it('should validate pickup time window is in the future', async () => {
      const pastTime = Date.now() - 3600000; // 1 hour ago
      const invalidData = {
        ...validShipmentData,
        pickupTimeWindow: {
          start: pastTime,
          end: pastTime + 3600000,
        },
      };

      await expect(
        createShipment(context as any, invalidData)
      ).rejects.toThrow('Invalid pickup time window: Pickup time must be in the future');
    });

    it('should validate delivery is after pickup', async () => {
      const timeWindow = getDefaultTimeWindow();
      const invalidData = {
        ...validShipmentData,
        pickupTimeWindow: timeWindow,
        deliveryTimeWindow: {
          start: timeWindow.start - 3600000, // Before pickup
          end: timeWindow.end - 3600000,
        },
      };

      await expect(
        createShipment(context as any, invalidData)
      ).rejects.toThrow('Invalid time windows: Delivery must be after pickup window');
    });

    it('should validate package weight is positive', async () => {
      const invalidData = {
        ...validShipmentData,
        packageDetails: {
          ...validShipmentData.packageDetails,
          weight: -5,
        },
      };

      await expect(
        createShipment(context as any, invalidData)
      ).rejects.toThrow('Invalid package weight: Must be greater than 0');
    });

    it('should validate package dimensions are positive', async () => {
      const invalidData = {
        ...validShipmentData,
        packageDetails: {
          ...validShipmentData.packageDetails,
          dimensions: { length: 30, width: -20, height: 15 },
        },
      };

      await expect(
        createShipment(context as any, invalidData)
      ).rejects.toThrow('Invalid package dimensions: All values must be greater than 0');
    });

    it('should generate tracking number if not provided', async () => {
      const dataWithoutTracking = {
        ...validShipmentData,
        trackingNumber: undefined as unknown as string,
      };

      // Mock Date.now for predictable tracking number
      vi.spyOn(Date, 'now').mockReturnValue(1704067200000);

      await createShipment(context as any, dataWithoutTracking);

      expect(context.db.insert).toHaveBeenCalledWith(
        'shipments',
        expect.objectContaining({
          trackingNumber: expect.stringContaining('NXS-1704067200000-'),
        })
      );

      vi.restoreAllMocks();
    });

    it('should require manager role', async () => {
      context.runQuery.mockResolvedValueOnce({
        _id: 'user_test',
        userId: 'user_driver_123',
        role: 'driver',
        companyId: mockCompany._id,
      });

      await expect(
        createShipment(context as any, validShipmentData)
      ).rejects.toThrow();
    });
  });

  describe('updateShipment', () => {
    it('should update shipment fields', async () => {
      const updates = {
        customerPhone: '+639987654321',
        priority: 'high' as const,
        specialInstructions: 'Call upon arrival',
      };

      const updated = await updateShipment(
        context as any,
        { id: mockShipment._id, updates }
      );

      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({
          customerPhone: '+639987654321',
          priority: 'high',
          specialInstructions: 'Call upon arrival',
          updatedAt: expect.any(Number),
        })
      );
      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'shipment.updated',
        })
      );
    });

    it('should prevent updating delivered shipments', async () => {
      const deliveredShipment = { ...mockShipment, status: 'delivered' };
      context.db.get.mockResolvedValueOnce(deliveredShipment);

      await expect(
        updateShipment(
          context as any,
          {
            id: mockShipment._id,
            updates: { customerPhone: '+639987654321' },
          }
        )
      ).rejects.toThrow("Cannot update shipment with status 'delivered'");
    });

    it('should prevent updating time windows for in_transit shipments', async () => {
      const inTransitShipment = { ...mockShipment, status: 'in_transit' };
      context.db.get.mockResolvedValueOnce(inTransitShipment);

      await expect(
        updateShipment(
          context as any,
          {
            id: mockShipment._id,
            updates: {
              pickupTimeWindow: getDefaultTimeWindow(),
            },
          }
        )
      ).rejects.toThrow('Cannot update time windows: Shipment is already in transit');
    });

    it('should prevent updating package details for assigned shipments', async () => {
      const assignedShipment = {
        ...mockShipment,
        status: 'assigned',
        driverId: mockDriver._id,
      };
      context.db.get.mockResolvedValueOnce(assignedShipment);

      await expect(
        updateShipment(
          context as any,
          {
            id: mockShipment._id,
            updates: {
              packageDetails: {
                weight: 10,
                dimensions: { length: 40, width: 30, height: 20 },
                description: 'Updated package',
                requiresSignature: true,
              },
            },
          }
        )
      ).rejects.toThrow('Cannot update package details: Shipment has been assigned or is in transit');
    });

    it('should validate updated time window logic', async () => {
      await expect(
        updateShipment(
          context as any,
          {
            id: mockShipment._id,
            updates: {
              pickupTimeWindow: {
                start: Date.now() + 3600000,
                end: Date.now(), // End before start
              },
            },
          }
        )
      ).rejects.toThrow('Invalid pickup time window: Start must be before end');
    });
  });

  describe('updateStatus', () => {
    it('should transition from pending to assigned', async () => {
      await updateStatus(
        context as any,
        {
          shipmentId: mockShipment._id,
          status: 'assigned',
        }
      );

      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({
          status: 'assigned',
          updatedAt: expect.any(Number),
        })
      );
    });

    it('should transition from assigned to in_transit and set pickedUpAt', async () => {
      const assignedShipment = {
        ...mockShipment,
        status: 'assigned',
        driverId: mockDriver._id,
      };
      context.db.get.mockResolvedValueOnce(assignedShipment);

      await updateStatus(
        context as any,
        {
          shipmentId: mockShipment._id,
          status: 'in_transit',
          metadata: { pickupTime: Date.now() },
        }
      );

      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({
          status: 'in_transit',
          pickedUpAt: expect.any(Number),
        })
      );
    });

    it('should require POD data for delivered status', async () => {
      const inTransitShipment = {
        ...mockShipment,
        status: 'in_transit',
        podData: undefined,
      };
      context.db.get.mockResolvedValueOnce(inTransitShipment);

      await expect(
        updateStatus(
          context as any,
          {
            shipmentId: mockShipment._id,
            status: 'delivered',
          }
        )
      ).rejects.toThrow('Cannot mark as delivered: POD data required. Use submitPOD mutation instead.');
    });

    it('should require reason for failed status', async () => {
      const inTransitShipment = { ...mockShipment, status: 'in_transit' };
      context.db.get.mockResolvedValueOnce(inTransitShipment);

      await expect(
        updateStatus(
          context as any,
          {
            shipmentId: mockShipment._id,
            status: 'failed',
          }
        )
      ).rejects.toThrow('Cannot mark as failed: Reason is required for failed deliveries.');
    });

    it('should accept failed status with reason', async () => {
      const inTransitShipment = { ...mockShipment, status: 'in_transit' };
      context.db.get.mockResolvedValueOnce(inTransitShipment);

      await updateStatus(
        context as any,
        {
          shipmentId: mockShipment._id,
          status: 'failed',
          reason: 'Customer not available',
          metadata: { retryAttempted: false },
        }
      );

      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({
          status: 'failed',
          failureReason: 'Customer not available',
          failedAt: expect.any(Number),
          statusMetadata: { retryAttempted: false },
        })
      );
      expect(context.runMutation).toHaveBeenCalledWith(
        'exceptions:create',
        expect.objectContaining({
          type: 'delivery_failed',
        })
      );
    });

    it('should prevent invalid status transitions', async () => {
      await expect(
        updateStatus(
          context as any,
          {
            shipmentId: mockShipment._id,
            status: 'delivered', // Cannot go from pending to delivered
          }
        )
      ).rejects.toThrow("Invalid status transition: Cannot go from 'pending' to 'delivered'");
    });

    it('should prevent invalid status values', async () => {
      await expect(
        updateStatus(
          context as any,
          {
            shipmentId: mockShipment._id,
            status: 'invalid_status',
          }
        )
      ).rejects.toThrow("Invalid status 'invalid_status'. Must be one of:");
    });

    it('should restrict drivers to in_transit and failed status updates only', async () => {
      const inTransitShipment = {
        ...mockShipment,
        status: 'in_transit',
        driverId: mockDriver._id,
      };
      context.db.get.mockResolvedValueOnce(inTransitShipment);

      context.runQuery.mockResolvedValueOnce({
        _id: 'user_test',
        userId: 'user_driver_123',
        role: 'driver',
        companyId: mockCompany._id,
      });

      // Driver trying to set status to cancelled (not allowed)
      await expect(
        updateStatus(
          context as any,
          {
            shipmentId: mockShipment._id,
            status: 'cancelled',
          }
        )
      ).rejects.toThrow("Forbidden: Drivers can only update status to 'in_transit' or 'failed'");
    });

    it('should allow drivers to update to in_transit', async () => {
      const assignedShipment = {
        ...mockShipment,
        status: 'assigned',
        driverId: mockDriver._id,
      };
      context.db.get.mockResolvedValueOnce(assignedShipment);

      context.runQuery
        .mockResolvedValueOnce({
          _id: 'user_test',
          userId: 'user_driver_123',
          role: 'driver',
          companyId: mockCompany._id,
        })
        .mockResolvedValueOnce({
          _id: mockDriver._id,
          userId: 'user_driver_123',
        });

      await updateStatus(
        context as any,
        {
          shipmentId: mockShipment._id,
          status: 'in_transit',
        }
      );

      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({
          status: 'in_transit',
          pickedUpAt: expect.any(Number),
        })
      );
    });
  });

  describe('State Transitions', () => {
    it('should support complete delivery lifecycle', async () => {
      const testShipment = { ...mockShipment, status: 'pending' };

      // Pending -> Assigned
      context.db.get.mockResolvedValueOnce({ ...testShipment, status: 'pending' });
      await updateStatus(
        context as any,
        { shipmentId: mockShipment._id, status: 'assigned' }
      );
      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({ status: 'assigned' })
      );

      // Assigned -> In Transit
      context.db.get.mockResolvedValueOnce({ ...testShipment, status: 'assigned' });
      await updateStatus(
        context as any,
        { shipmentId: mockShipment._id, status: 'in_transit' }
      );
      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({ status: 'in_transit', pickedUpAt: expect.any(Number) })
      );
    });

    it('should support cancellation from any non-terminal state', async () => {
      const states: Array<'pending' | 'assigned' | 'in_transit'> = ['pending', 'assigned', 'in_transit'];

      for (const status of states) {
        context.db.get.mockResolvedValueOnce({ ...mockShipment, status });
        context.db.patch.mockClear();

        await updateStatus(
          context as any,
          { shipmentId: mockShipment._id, status: 'cancelled' }
        );

        expect(context.db.patch).toHaveBeenCalledWith(
          mockShipment._id,
          expect.objectContaining({ status: 'cancelled' })
        );
      }
    });

    it('should not allow transitions from terminal states', async () => {
      const terminalStates = ['delivered', 'cancelled'] as const;

      for (const status of terminalStates) {
        context.db.get.mockResolvedValueOnce({ ...mockShipment, status });

        await expect(
          updateStatus(
            context as any,
            { shipmentId: mockShipment._id, status: 'assigned' }
          )
        ).rejects.toThrow(/Invalid status transition/);
      }
    });

    it('should allow retry after failed delivery', async () => {
      context.db.get.mockResolvedValueOnce({ ...mockShipment, status: 'failed' });

      await updateStatus(
        context as any,
        {
          shipmentId: mockShipment._id,
          status: 'in_transit',
          metadata: { retry: true },
        }
      );

      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({ status: 'in_transit' })
      );
    });
  });

  describe('Audit Logging', () => {
    it('should create audit log on shipment creation', async () => {
      const validData = {
        trackingNumber: 'NXS-2024-001',
        customerName: 'Test Customer',
        customerPhone: '+639123456789',
        pickupAddress: '123 Test St',
        pickupCoordinates: MANILA_LOCATIONS.manila,
        deliveryAddress: '456 Test Ave',
        deliveryCoordinates: MANILA_LOCATIONS.quezon_city,
        pickupTimeWindow: getDefaultTimeWindow(),
        deliveryTimeWindow: {
          start: getDefaultTimeWindow().start + 7200000,
          end: getDefaultTimeWindow().end + 7200000,
        },
        packageDetails: {
          weight: 5,
          dimensions: { length: 30, width: 20, height: 15 },
          description: 'Test package',
          requiresSignature: false,
        },
      };

      await createShipment(context as any, validData);

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'shipment.created',
          entityType: 'shipment',
          metadata: expect.objectContaining({
            customerName: 'Test Customer',
          }),
        })
      );
    });

    it('should create audit log on shipment update', async () => {
      await updateShipment(
        context as any,
        {
          id: mockShipment._id,
          updates: { priority: 'high' as const },
        }
      );

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'shipment.updated',
          entityType: 'shipment',
          changes: expect.objectContaining({
            before: expect.any(Object),
            after: expect.any(Object),
          }),
        })
      );
    });

    it('should create audit log on status change', async () => {
      await updateStatus(
        context as any,
        {
          shipmentId: mockShipment._id,
          status: 'assigned',
        }
      );

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'shipment.status_updated',
          changes: expect.objectContaining({
            before: { status: 'pending' },
            after: { status: 'assigned' },
          }),
        })
      );
    });

    it('should include metadata in audit logs', async () => {
      await updateStatus(
        context as any,
        {
          shipmentId: mockShipment._id,
          status: 'failed',
          reason: 'Customer unavailable',
          metadata: { retryScheduled: true },
        }
      );

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          metadata: expect.objectContaining({
            reason: 'Customer unavailable',
            metadata: { retryScheduled: true },
          }),
        })
      );
    });
  });
});
