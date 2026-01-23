/**
 * NEXUS Fleet Management Platform
 *
 * Test Suite: Driver Assignment and POD
 *
 * Tests for driver assignment workflow and proof of delivery submission.
 * Covers:
 * - assignDriver mutation
 * - submitPOD mutation
 * - Geofence validation
 * - Driver permissions
 * - Audit trail for assignments and deliveries
 *
 * @module convex/shipments/__tests__/assignment.test
 */

import { describe, it, expect, beforeEach } from 'vitest';
import type { Id } from '../../_generated/dataModel';
import { MANILA_LOCATIONS } from '../../__tests__/testHelpers';
import {
  createShipmentTestContext,
  createDriverTestContext,
  mockManager,
  mockDriver,
  inactiveDriver,
  otherCompanyDriver,
  mockShipment,
  assignedShipment,
  inTransitShipment,
  mockCompany,
} from './testHelpers';
import assignDriverQuery from '../mutations/assignDriver';
import submitPODQuery from '../mutations/submitPOD';

// Helper to access handler from Convex query/mutation default exports
const h = <T,>(q: { handler: T }): T => q.handler;

// ===== TEST SUITES =====

describe('Driver Assignment and POD', () => {
  let context: ReturnType<typeof createShipmentTestContext>;

  // Shared POD test data - defined at describe level for use across all tests
  const validPODData = {
    shipmentId: inTransitShipment._id,
    photoUrl: 'https://storage.nexus.com/pod/test-001.jpg',
    signatureData: 'data:image/png;base64,iVBORw0KG...',
    gpsLocation: MANILA_LOCATIONS.quezon_city,
    recipientName: 'Juan Dela Cruz',
    deliveryNotes: 'Left at reception',
  };

  beforeEach(() => {
    context = createShipmentTestContext();
  });

  describe('assignDriver', () => {
    it('should assign driver to pending shipment', async () => {
      const result = await h(assignDriverQuery)(
        context as any,
        {
          shipmentId: mockShipment._id,
          driverId: mockDriver._id,
        }
      );

      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({
          driverId: mockDriver._id,
          status: 'assigned',
          assignedAt: expect.any(Number),
          assignedBy: mockManager.userId,
          updatedAt: expect.any(Number),
        })
      );

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'shipment.assigned',
          entityType: 'shipment',
          changes: expect.objectContaining({
            before: { driverId: undefined, status: 'pending' },
            after: { driverId: mockDriver._id, status: 'assigned' },
          }),
        })
      );
    });

    it('should record assignment reason from AI', async () => {
      const aiReason = 'AI auto-dispatch: Optimal route match (confidence: 0.92)';

      await h(assignDriverQuery)(
        context as any,
        {
          shipmentId: mockShipment._id,
          driverId: mockDriver._id,
          assignmentReason: aiReason,
        }
      );

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          metadata: expect.objectContaining({
            driverName: mockDriver.name,
            assignmentReason: aiReason,
          }),
        })
      );
    });

    it('should prevent assignment to non-pending shipments', async () => {
      context.db.get.mockResolvedValueOnce(assignedShipment);

      await expect(
        h(assignDriverQuery)(
          context as any,
          {
            shipmentId: assignedShipment._id,
            driverId: mockDriver._id,
          }
        )
      ).rejects.toThrow(`Cannot assign driver to shipment with status 'assigned': Only pending shipments can be assigned`);
    });

    it('should prevent reassignment of already assigned shipments', async () => {
      const assignedWithDriver = { ...mockShipment, driverId: mockDriver._id };
      // Override runQuery to return the assigned shipment
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'shipments:get' && args.id === mockShipment._id) {
          return assignedWithDriver;
        }
        if (name === 'users:getProfile') {
          return { _id: 'user_test', userId: mockManager.userId, role: mockManager.role, companyId: mockManager.companyId };
        }
        return null;
      });

      await expect(
        h(assignDriverQuery)(
          context as any,
          {
            shipmentId: mockShipment._id,
            driverId: mockDriver._id,
          }
        )
      ).rejects.toThrow(`Shipment already assigned to driver ${mockDriver._id}`);
    });

    it('should validate driver exists', async () => {
      // Override runQuery to return the shipment, and db.get to return null for driver
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'shipments:get' && args.id === mockShipment._id) {
          return mockShipment;
        }
        if (name === 'users:getProfile') {
          return { _id: 'user_test', userId: mockManager.userId, role: mockManager.role, companyId: mockManager.companyId };
        }
        return null;
      });
      context.db.get.mockResolvedValueOnce(null); // Driver not found

      await expect(
        h(assignDriverQuery)(
          context as any,
          {
            shipmentId: mockShipment._id,
            driverId: 'driver_nonexistent' as Id<'drivers'>,
          }
        )
      ).rejects.toThrow('Driver not found');
    });

    it('should validate driver belongs to same company', async () => {
      await expect(
        h(assignDriverQuery)(
          context as any,
          {
            shipmentId: mockShipment._id,
            driverId: otherCompanyDriver._id,
          }
        )
      ).rejects.toThrow('Forbidden: Driver does not belong to your company');
    });

    it('should only assign active drivers', async () => {
      await expect(
        h(assignDriverQuery)(
          context as any,
          {
            shipmentId: mockShipment._id,
            driverId: inactiveDriver._id,
          }
        )
      ).rejects.toThrow(`Cannot assign driver with status 'inactive': Only active drivers can be assigned shipments`);
    });

    it('should require manager role', async () => {
      context.runQuery.mockResolvedValueOnce({
        _id: 'user_test',
        userId: 'user_driver_123',
        role: 'driver',
        companyId: mockCompany._id,
      });

      await expect(
        h(assignDriverQuery)(
          context as any,
          {
            shipmentId: mockShipment._id,
            driverId: mockDriver._id,
          }
        )
      ).rejects.toThrow();
    });

    it('should support custom assignment by field', async () => {
      const customAssigner = 'system_ai_dispatcher';

      await h(assignDriverQuery)(
        context as any,
        {
          shipmentId: mockShipment._id,
          driverId: mockDriver._id,
          assignedBy: customAssigner,
        }
      );

      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({
          assignedBy: customAssigner,
        })
      );
    });

    it('should create audit log with driver name', async () => {
      await h(assignDriverQuery)(
        context as any,
        {
          shipmentId: mockShipment._id,
          driverId: mockDriver._id,
        }
      );

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          metadata: expect.objectContaining({
            trackingNumber: mockShipment.trackingNumber,
            driverName: mockDriver.name,
          }),
        })
      );
    });
  });

  describe('submitPOD', () => {
    it('should submit POD for in_transit shipment', async () => {
      const result = await h(submitPODQuery)(context as any, validPODData);

      expect(context.db.patch).toHaveBeenCalledWith(
        inTransitShipment._id,
        expect.objectContaining({
          status: 'delivered',
          podData: expect.objectContaining({
            photoUrl: validPODData.photoUrl,
            signatureData: validPODData.signatureData,
            recipientName: validPODData.recipientName,
            deliveryNotes: validPODData.deliveryNotes,
            submittedAt: expect.any(Number),
            withinGeofence: true,
          }),
          deliveredAt: expect.any(Number),
        })
      );

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'shipment.pod_submitted',
          changes: expect.objectContaining({
            before: { status: 'in_transit', podData: undefined },
            after: expect.objectContaining({
              status: 'delivered',
              podData: expect.any(Object),
            }),
          }),
        })
      );
    });

    it('should require photo URL', async () => {
      await expect(
        h(submitPODQuery)(context as any, {
          ...validPODData,
          photoUrl: '',
        })
      ).rejects.toThrow('Photo URL is required for proof of delivery');
    });

    it('should accept POD with optional signature data', async () => {
      // Signature data is optional in current schema
      await h(submitPODQuery)(context as any, {
        ...validPODData,
        signatureData: undefined,
      });

      expect(context.db.patch).toHaveBeenCalled();
    });

    it('should allow POD without signature', async () => {
      // Note: signature requirements are determined by business rules, not schema field
      const noSigRequiredShipment = {
        ...inTransitShipment,
      };
      // Need to mock both db.get and runQuery for requireCompanyShipment
      context.db.get.mockResolvedValueOnce(noSigRequiredShipment);
      // Explicitly handle users:getProfile for auth and shipments:get
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'users:getProfile') {
          return {
            _id: 'user_test',
            userId: mockManager.userId,
            role: mockManager.role,
            companyId: mockManager.companyId,
          };
        }
        if (name === 'shipments:get' && args.id === inTransitShipment._id) {
          return noSigRequiredShipment;
        }
        return null;
      });

      await h(submitPODQuery)(context as any, {
        ...validPODData,
        signatureData: undefined,
      });

      expect(context.db.patch).toHaveBeenCalled();
    });

    it('should validate GPS location', async () => {
      await expect(
        h(submitPODQuery)(context as any, {
          ...validPODData,
          gpsLocation: { lat: NaN, lng: MANILA_LOCATIONS.quezon_city.lng },
        })
      ).rejects.toThrow('Valid GPS location is required for proof of delivery');
    });

    it('should only accept POD for in_transit shipments', async () => {
      context.db.get.mockResolvedValueOnce(assignedShipment);
      // Explicitly handle users:getProfile for auth and shipments:get
      // Note: validPODData uses inTransitShipment._id, so we need to return assignedShipment for that ID
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'users:getProfile') {
          return {
            _id: 'user_test',
            userId: mockManager.userId,
            role: mockManager.role,
            companyId: mockManager.companyId,
          };
        }
        if (name === 'shipments:get' && args.id === inTransitShipment._id) {
          // Return assignedShipment (not inTransit) to test status validation
          return assignedShipment;
        }
        return null;
      });

      await expect(
        h(submitPODQuery)(context as any, validPODData)
      ).rejects.toThrow(`Cannot submit POD for shipment with status 'assigned': Only in_transit shipments can have POD submitted`);
    });

    it('should allow managers to submit POD on behalf of drivers', async () => {
      await h(submitPODQuery)(context as any, {
        ...validPODData,
        submittedBy: 'manager_override',
      });

      expect(context.db.patch).toHaveBeenCalledWith(
        inTransitShipment._id,
        expect.objectContaining({
          podData: expect.objectContaining({
            submittedBy: 'manager_override',
          }),
        })
      );
    });

    it('should allow drivers to submit POD for their own shipments', async () => {
      // Explicitly handle all queries for driver auth
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'users:getProfile') {
          return {
            _id: 'user_test',
            userId: 'user_driver_123',
            role: 'driver',
            companyId: mockCompany._id,
          };
        }
        if (name === 'drivers:getByUserId') {
          return {
            _id: mockDriver._id,
            userId: 'user_driver_123',
          };
        }
        if (name === 'shipments:get' && args.id === inTransitShipment._id) {
          return inTransitShipment;
        }
        return null;
      });

      await h(submitPODQuery)(context as any, validPODData);

      expect(context.db.patch).toHaveBeenCalled();
    });

    it('should prevent drivers from submitting POD for other drivers shipments', async () => {
      const otherDriverShipment = {
        ...inTransitShipment,
        driverId: 'driver_other_123' as Id<'drivers'>,
      };
      context.db.get.mockResolvedValueOnce(otherDriverShipment);

      // Explicitly handle all queries for driver auth
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'users:getProfile') {
          return {
            _id: 'user_test',
            userId: 'user_driver_123',
            role: 'driver',
            companyId: mockCompany._id,
          };
        }
        if (name === 'drivers:getByUserId') {
          return {
            _id: mockDriver._id,
            userId: 'user_driver_123',
          };
        }
        if (name === 'shipments:get' && args.id === otherDriverShipment._id) {
          return otherDriverShipment;
        }
        return null;
      });

      // Error comes from requireCompanyShipment, not submitPOD's own check
      await expect(
        h(submitPODQuery)(context as any, validPODData)
      ).rejects.toThrow('Forbidden: Shipment is not assigned to you');
    });
  });

  describe('Geofence Validation', () => {
    it('should accept POD within 100m of delivery location', async () => {
      const nearLocation = {
        lat: MANILA_LOCATIONS.quezon_city.lat + 0.0005, // ~50m away
        lng: MANILA_LOCATIONS.quezon_city.lng + 0.0005,
      };

      await h(submitPODQuery)(context as any, {
        ...validPODData,
        gpsLocation: nearLocation,
      });

      expect(context.db.patch).toHaveBeenCalledWith(
        inTransitShipment._id,
        expect.objectContaining({
          podData: expect.objectContaining({
            withinGeofence: true,
            distanceFromTarget: expect.any(Number),
          }),
        })
      );

      // Should not create exception
      expect(context.runMutation).not.toHaveBeenCalledWith(
        'exceptions:create',
        expect.objectContaining({
          type: 'geofence_violation',
        })
      );
    });

    it('should create exception when POD is outside 100m geofence', async () => {
      const farLocation = {
        lat: MANILA_LOCATIONS.quezon_city.lat + 0.002, // ~220m away
        lng: MANILA_LOCATIONS.quezon_city.lng + 0.002,
      };

      await h(submitPODQuery)(context as any, {
        ...validPODData,
        gpsLocation: farLocation,
      });

      // Should still submit POD
      expect(context.db.patch).toHaveBeenCalled();

      // But should create geofence violation exception
      expect(context.runMutation).toHaveBeenCalledWith(
        'exceptions:create',
        expect.objectContaining({
          type: 'geofence_violation',
          severity: 'medium',
          description: expect.stringContaining('POD submitted'),
          metadata: expect.objectContaining({
            submissionLocation: farLocation,
            targetLocation: inTransitShipment.delivery.coordinates,
            distance: expect.any(Number),
            photoUrl: validPODData.photoUrl,
          }),
        })
      );
    });

    it('should record distance from target location', async () => {
      const specificLocation = {
        lat: MANILA_LOCATIONS.quezon_city.lat + 0.001,
        lng: MANILA_LOCATIONS.quezon_city.lng,
      };

      await h(submitPODQuery)(context as any, {
        ...validPODData,
        gpsLocation: specificLocation,
      });

      expect(context.db.patch).toHaveBeenCalledWith(
        inTransitShipment._id,
        expect.objectContaining({
          podData: expect.objectContaining({
            distanceFromTarget: expect.any(Number),
          }),
        })
      );
    });

    it('should include geofence status in audit log', async () => {
      await h(submitPODQuery)(context as any, validPODData);

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          metadata: expect.objectContaining({
            distance: expect.stringContaining('m from target'),
            withinGeofence: expect.any(Boolean),
          }),
        })
      );
    });
  });

  describe('POD Data Structure', () => {
    it('should include all required POD fields', async () => {
      await h(submitPODQuery)(context as any, validPODData);

      expect(context.db.patch).toHaveBeenCalledWith(
        inTransitShipment._id,
        expect.objectContaining({
          podData: expect.objectContaining({
            photoUrl: expect.any(String),
            signatureData: expect.any(String),
            gpsLocation: expect.objectContaining({
              lat: expect.any(Number),
              lng: expect.any(Number),
            }),
            recipientName: expect.any(String),
            deliveryNotes: expect.any(String),
            submittedAt: expect.any(Number),
            submittedBy: expect.any(String),
            distanceFromTarget: expect.any(Number),
            withinGeofence: expect.any(Boolean),
          }),
        })
      );
    });

    it('should default recipient name to customer name if not provided', async () => {
      await h(submitPODQuery)(context as any, {
        ...validPODData,
        recipientName: undefined,
      });

      expect(context.db.patch).toHaveBeenCalledWith(
        inTransitShipment._id,
        expect.objectContaining({
          podData: expect.objectContaining({
            recipientName: inTransitShipment.customerName,
          }),
        })
      );
    });

    it('should record submitter information', async () => {
      const customSubmitter = 'driver_app_v2.1.0';

      await h(submitPODQuery)(context as any, {
        ...validPODData,
        submittedBy: customSubmitter,
      });

      expect(context.db.patch).toHaveBeenCalledWith(
        inTransitShipment._id,
        expect.objectContaining({
          podData: expect.objectContaining({
            submittedBy: customSubmitter,
          }),
          updatedBy: mockManager.userId,
        })
      );
    });
  });

  describe('Assignment and POD Workflow', () => {
    it('should support complete assignment to delivery flow', async () => {
      // Step 1: Assign driver
      context.db.get.mockImplementation(async (id: string) => {
        if (id === mockShipment._id.toString()) return mockShipment;
        if (id === mockDriver._id.toString()) return mockDriver;
        return null;
      });
      // Ensure drivers:get returns the active driver and users:getProfile works
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'drivers:get' && args.id === mockDriver._id) {
          return mockDriver;
        }
        if (name === 'users:getProfile') {
          return {
            _id: 'user_test',
            userId: mockManager.userId,
            role: mockManager.role,
            companyId: mockManager.companyId,
          };
        }
        if (name === 'shipments:get' && args.id === mockShipment._id) {
          return mockShipment;
        }
        return null;
      });

      await h(assignDriverQuery)(
        context as any,
        {
          shipmentId: mockShipment._id,
          driverId: mockDriver._id,
        }
      );
      expect(context.db.patch).toHaveBeenCalledWith(
        mockShipment._id,
        expect.objectContaining({ status: 'assigned' })
      );

      // Step 2: Update to in_transit
      const assignedShipment = { ...mockShipment, status: 'assigned', driverId: mockDriver._id };
      context.db.get.mockImplementation(async (id: string) => {
        if (id === assignedShipment._id.toString()) return assignedShipment;
        if (id === mockDriver._id.toString()) return mockDriver;
        return null;
      });
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'shipments:get' && args.id === assignedShipment._id) {
          return assignedShipment;
        }
        if (name === 'users:getProfile') {
          return {
            _id: 'user_test',
            userId: mockManager.userId,
            role: mockManager.role,
            companyId: mockManager.companyId,
          };
        }
        return null;
      });

      // Note: This would normally call updateStatus, but for this test we're just verifying the flow

      // Step 3: Submit POD
      const inTransitShipment = { ...assignedShipment, status: 'in_transit' };
      context.db.get.mockResolvedValueOnce(inTransitShipment);
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'shipments:get' && args.id === inTransitShipment._id) {
          return inTransitShipment;
        }
        if (name === 'users:getProfile') {
          return {
            _id: 'user_test',
            userId: mockManager.userId,
            role: mockManager.role,
            companyId: mockManager.companyId,
          };
        }
        return null;
      });

      await h(submitPODQuery)(context as any, {
        shipmentId: inTransitShipment._id,
        photoUrl: 'https://storage.nexus.com/pod/final.jpg',
        signatureData: 'data:image/png;base64,abc123',
        gpsLocation: MANILA_LOCATIONS.quezon_city,
        recipientName: 'Juan Dela Cruz',
      });

      expect(context.db.patch).toHaveBeenCalledWith(
        inTransitShipment._id,
        expect.objectContaining({
          status: 'delivered',
          podData: expect.any(Object),
        })
      );
    });

    it('should prevent POD submission for unassigned shipments', async () => {
      context.db.get.mockResolvedValueOnce(mockShipment); // status: pending, driverId: undefined
      // Explicitly handle users:getProfile for auth and shipments:get
      // Note: validPODData uses inTransitShipment._id, so we need to return mockShipment (pending) for that ID
      context.runQuery.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        if (name === 'users:getProfile') {
          return {
            _id: 'user_test',
            userId: mockManager.userId,
            role: mockManager.role,
            companyId: mockManager.companyId,
          };
        }
        if (name === 'shipments:get' && args.id === inTransitShipment._id) {
          // Return mockShipment (pending, not assigned) to test unassigned shipment validation
          return mockShipment;
        }
        return null;
      });

      await expect(
        h(submitPODQuery)(context as any, validPODData)
      ).rejects.toThrow("Cannot submit POD for shipment with status 'pending'");
    });
  });

  describe('Audit Trail', () => {
    it('should create audit log for assignment', async () => {
      await h(assignDriverQuery)(
        context as any,
        {
          shipmentId: mockShipment._id,
          driverId: mockDriver._id,
        }
      );

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'shipment.assigned',
          entityType: 'shipment',
          entityId: mockShipment._id.toString(),
          changes: expect.objectContaining({
            before: { driverId: undefined, status: 'pending' },
            after: { driverId: mockDriver._id, status: 'assigned' },
          }),
        })
      );
    });

    it('should create audit log for POD submission', async () => {
      await h(submitPODQuery)(context as any, validPODData);

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          action: 'shipment.pod_submitted',
          entityType: 'shipment',
          changes: expect.objectContaining({
            before: expect.objectContaining({
              status: 'in_transit',
              podData: undefined,
            }),
            after: expect.objectContaining({
              status: 'delivered',
              podData: expect.any(Object),
            }),
          }),
        })
      );
    });

    it('should include tracking number in audit logs', async () => {
      await h(assignDriverQuery)(
        context as any,
        {
          shipmentId: mockShipment._id,
          driverId: mockDriver._id,
        }
      );

      expect(context.runMutation).toHaveBeenCalledWith(
        'audit_logs:create',
        expect.objectContaining({
          metadata: expect.objectContaining({
            trackingNumber: mockShipment.trackingNumber,
          }),
        })
      );
    });
  });
});
