/**
 * Shipments Module - Phase 4 Tests (T038-T041)
 *
 * Focus: POD submission workflow, signature validation, exception reporting,
 * and geofence validation behavior.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock auth helpers used by shipment mutations to keep these tests focused on
// shipment workflow logic (not RBAC implementation).
vi.mock("../../lib/auth", () => {
  return {
    requireRole: vi.fn(),
    requireCompanyShipment: vi.fn(),
    createAuditLog: vi.fn(),
  };
});

import { requireRole, requireCompanyShipment, createAuditLog } from "../../lib/auth";
import submitPODQuery from "../mutations/submitPOD";
import updateStatusQuery from "../mutations/updateStatus";

// Helper to access handler from Convex query/mutation default exports
const h = <T,>(q: { handler: T }): T => q.handler;


type MockCtx = {
  runQuery: MockFunction;
  runMutation: MockFunction;
  db: {
    get: MockFunction;
    patch: MockFunction;
  };
};

function createCtx(): MockCtx {
  return {
    runQuery: vi.fn(),
    runMutation: vi.fn(),
    db: {
      get: vi.fn(),
      patch: vi.fn(),
    },
  };
}

describe("Shipments Module - Phase 4 (Sprint 6)", () => {
  const user = { userId: "user_driver_1", role: "driver", companyId: "company_1" };

  beforeEach(() => {
    vi.mocked(requireRole).mockResolvedValue(user as any);
    vi.mocked(createAuditLog).mockResolvedValue(undefined as any);
  });

  it("T038: POD capture workflow (submitPOD marks delivered + stores POD data)", async () => {
    const ctx = createCtx();
    const shipmentId = "ship_1";

    const shipment = {
      _id: shipmentId,
      companyId: "company_1",
      status: "in_transit",
      driverId: "driver_1",
      delivery: { coordinates: { lat: 14.6238, lng: 121.0995 } },
      trackingNumber: "TRK-001",
      podData: undefined,
    };

    vi.mocked(requireCompanyShipment).mockResolvedValue(shipment as any);
    ctx.runQuery.mockResolvedValue({ _id: "driver_1" });
    ctx.db.get.mockResolvedValue({ ...shipment, status: "delivered" });

    const mutationDef = submitPODQuery as unknown as { handler: (ctx: any, args: any) => Promise<any> };
    const result = await mutationDef.handler(ctx, {
      shipmentId,
      photoUrl: "https://example.com/pod.jpg",
      gpsLocation: { lat: 14.62385, lng: 121.09945 },
      recipientName: "Juan Dela Cruz",
    });

    expect(ctx.db.patch).toHaveBeenCalledWith(
      shipmentId,
      expect.objectContaining({
        status: "delivered",
        podData: expect.objectContaining({
          photoUrl: "https://example.com/pod.jpg",
          withinGeofence: expect.any(Boolean),
        }),
      })
    );
    expect(createAuditLog).toHaveBeenCalled();
    expect(result.status).toBe("delivered");
  });

  it("T039: POD submission without signature (signature optional in current schema)", async () => {
    const ctx = createCtx();
    const shipmentId = "ship_sig_1";

    vi.mocked(requireCompanyShipment).mockResolvedValue(
      {
        _id: shipmentId,
        companyId: "company_1",
        status: "in_transit",
        driverId: "driver_1",
        delivery: { coordinates: { lat: 14.6238, lng: 121.0995 } },
        trackingNumber: "TRK-002",
      } as any
    );
    ctx.runQuery.mockResolvedValue({ _id: "driver_1" });
    ctx.db.get.mockResolvedValue({ status: "delivered" });

    const mutationDef = submitPODQuery as unknown as { handler: (ctx: any, args: any) => Promise<any> };
    // POD submission should succeed even without signature (signature is optional in current schema)
    const result = await mutationDef.handler(ctx, {
      shipmentId,
      photoUrl: "https://example.com/pod.jpg",
      gpsLocation: { lat: 14.62385, lng: 121.09945 },
    });

    expect(ctx.db.patch).toHaveBeenCalled();
    expect(createAuditLog).toHaveBeenCalled();
  });

  it("T040: Exception reporting flow (updateStatus failed creates delivery_failed exception)", async () => {
    const ctx = createCtx();
    const shipmentId = "ship_fail_1";

    vi.mocked(requireCompanyShipment).mockResolvedValue(
      {
        _id: shipmentId,
        companyId: "company_1",
        status: "in_transit",
        driverId: "driver_1",
        trackingNumber: "TRK-003",
      } as any
    );

    ctx.runQuery.mockResolvedValue({ _id: "driver_1" });
    ctx.db.get.mockResolvedValue({ _id: shipmentId, status: "failed" });

    const mutationDef = updateStatusQuery as unknown as { handler: (ctx: any, args: any) => Promise<any> };
    const result = await mutationDef.handler(ctx, {
      shipmentId,
      status: "failed",
      reason: "Customer not available",
      metadata: { retryAttempted: false },
    });

    expect(ctx.db.patch).toHaveBeenCalledWith(
      shipmentId,
      expect.objectContaining({ status: "failed", failureReason: "Customer not available" })
    );
    expect(ctx.runMutation).toHaveBeenCalledWith(
      "exceptions:create",
      expect.objectContaining({ type: "delivery_failed", severity: "medium" })
    );
    expect(result.status).toBe("failed");
  });

  it("T041: Geofence validation (submitPOD creates geofence_violation when >100m away)", async () => {
    const ctx = createCtx();
    const shipmentId = "ship_geo_1";

    const shipment = {
      _id: shipmentId,
      companyId: "company_1",
      status: "in_transit",
      driverId: "driver_1",
      delivery: { coordinates: { lat: 14.6238, lng: 121.0995 } },
      trackingNumber: "TRK-004",
      podData: undefined,
    };

    vi.mocked(requireCompanyShipment).mockResolvedValue(shipment as any);
    ctx.runQuery.mockResolvedValue({ _id: "driver_1" });
    ctx.db.get.mockResolvedValue({ ...shipment, status: "delivered" });

    const mutationDef = submitPODQuery as unknown as { handler: (ctx: any, args: any) => Promise<any> };
    const result = await mutationDef.handler(ctx, {
      shipmentId,
      photoUrl: "https://example.com/pod.jpg",
      gpsLocation: { lat: 14.6305, lng: 121.1105 }, // far enough (>100m)
    });

    expect(ctx.runMutation).toHaveBeenCalledWith(
      "exceptions:create",
      expect.objectContaining({ type: "geofence_violation", severity: "medium" })
    );
    expect(ctx.db.patch).toHaveBeenCalledWith(
      shipmentId,
      expect.objectContaining({
        podData: expect.objectContaining({ withinGeofence: false }),
      })
    );
    expect(result.status).toBe("delivered");
  });
});

