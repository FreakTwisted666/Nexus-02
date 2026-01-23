/**
 * GPS Logs Module - Phase 4 Tests (T034-T037)
 *
 * Tests the GPS module behavior beyond pure validators:
 * - Mutation-level validation guards
 * - Mock location / VPN anti-spoofing workflows
 * - Telemetry anomaly handling (teleportation) and route trail retrieval
 */

import { describe, it, expect, vi } from "vitest";

import getRouteHistory from "../getRouteHistory";
import logGPSPoint from "../logGPSPoint";
import markMockLocation from "../markMockLocation";
import markVPNDetected from "../markVPNDetected";

type QueryBuilder = {
  eq: (field: string, value: unknown) => QueryBuilder;
  order: (direction: "asc" | "desc") => QueryBuilder;
};

function createQueryChain<T>(results: T[]) {
  const builder: QueryBuilder = {
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
  };

  return {
    withIndex: vi.fn((_indexName: string, cb: (q: QueryBuilder) => unknown) => {
      cb(builder);
      return {
        take: vi.fn().mockResolvedValue(results),
      };
    }),
  };
}

function createBaseCtx(overrides?: {
  authIdentity?: { subject: string };
  runQueryImpl?: (name: string, args: Record<string, unknown>) => unknown;
}) {
  const identity = overrides?.authIdentity ?? { subject: "user_driver_1" };
  const driverProfile = {
    _id: "driver_1",
    companyId: "company_1",
    performanceMetrics: { fraudIncidents: 0 },
  };

  const userProfile = {
    _id: "user_1",
    userId: "user_driver_1",
    role: "driver",
    companyId: "company_1",
  };

  const runQueryImpl =
    overrides?.runQueryImpl ??
    ((name: string) => {
      if (name === "drivers:getByUserId") {return driverProfile;}
      if (name === "users:getProfile") {return userProfile;}
      return null;
    });

  return {
    auth: {
      getUserIdentity: vi.fn().mockResolvedValue(identity),
    },
    runQuery: vi.fn().mockImplementation(runQueryImpl),
    runMutation: vi.fn().mockResolvedValue(null),
    db: {
      get: vi.fn(),
      query: vi.fn(),
      insert: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
    _driverProfile: driverProfile,
  };
}

describe("GPS Module - Phase 4 (Sprint 5)", () => {
  it("T034: GPS validation (coordinate bounds, accuracy checks)", async () => {
    const ctx = createBaseCtx();

    const mutationDef = logGPSPoint as unknown as {
      handler: (ctx: unknown, args: Record<string, unknown>) => Promise<unknown>;
    };

    await expect(
      mutationDef.handler(ctx, {
        lat: 95, // invalid
        lng: 120.9842,
        timestamp: Date.now(),
        accuracy: 10,
      })
    ).rejects.toThrow(/GPS validation failed/i);
  });

  it("T035: Mock location detection workflow (markMockLocation)", async () => {
    const ctx = createBaseCtx();

    const gpsLog = {
      _id: "gps_1",
      driverId: "driver_1",
      timestamp: Date.now(),
      coordinates: { lat: 14.5995, lng: 120.9842 },
    };
    const driver = { _id: "driver_1", companyId: "company_1", performanceMetrics: { fraudIncidents: 2 } };

    ctx.db.get
      .mockResolvedValueOnce(gpsLog) // gps log
      .mockResolvedValueOnce(driver); // driver profile
    ctx.db.insert.mockResolvedValueOnce("exception_1");

    const mutationDef = markMockLocation as unknown as {
      handler: (ctx: any, args: any) => Promise<any>;
    };

    const result = await mutationDef.handler(ctx, {
      gpsLogId: "gps_1",
      detectedAt: Date.now(),
      deviceInfo: { mockLocationEnabled: true },
    });

    expect(result.success).toBe(true);
    expect(ctx.db.patch).toHaveBeenCalledWith("gps_1", { isMockLocation: true });
    expect(ctx.db.insert).toHaveBeenCalledWith(
      "exceptions",
      expect.objectContaining({ type: "mock_location", severity: "HIGH" })
    );
    expect(ctx.runMutation).toHaveBeenCalledWith(
      "audit_logs:create",
      expect.objectContaining({ action: "gps_marked_mock" })
    );
  });

  it("T036: Telemetry analyzer (speed anomalies) + route trail retrieval", async () => {
    const now = Date.now();
    const previousLog = {
      _id: "gps_prev_1",
      driverId: "driver_1",
      timestamp: now,
      coordinates: { lat: 14.5869, lng: 120.9698 }, // Manila
    };

    const ctx = createBaseCtx();

    // Query for previous GPS point
    ctx.db.query.mockReturnValueOnce(createQueryChain([previousLog]));

    // Insert exception (teleportation) then insert GPS log
    ctx.db.insert
      .mockResolvedValueOnce("exception_teleport_1")
      .mockResolvedValueOnce("gps_new_1");

    // Driver fraud incidents update + currentLocation update
    ctx.db.patch.mockResolvedValue(null);

    const logMutation = logGPSPoint as unknown as {
      handler: (ctx: any, args: any) => Promise<any>;
    };

    const result = await logMutation.handler(ctx, {
      lat: 16.4023, // Baguio
      lng: 120.596,
      timestamp: now + 30_000, // 30s later => impossible speed
      accuracy: 10,
    });

    expect(result.teleportationDetected).toBe(true);
    expect(ctx.db.insert).toHaveBeenCalledWith(
      "exceptions",
      expect.objectContaining({ type: "teleportation" })
    );

    // Route history retrieval: only returns logs within route time range
    const route = { _id: "route_1", companyId: "company_1", driverId: "driver_1", startTime: now, endTime: now + 60_000 };
    const allLogs = [
      { _id: "gps_in_1", timestamp: now + 1_000 },
      { _id: "gps_out_1", timestamp: now + 120_000 },
    ];

    ctx.db.get.mockResolvedValueOnce(route);
    ctx.db.query.mockReturnValueOnce(createQueryChain(allLogs));

    const routeQuery = getRouteHistory as unknown as {
      handler: (ctx: any, args: any) => Promise<any>;
    };
    const trail = await routeQuery.handler(ctx, { routeId: "route_1" });

    expect(trail.totalPoints).toBe(1);
    expect(trail.gpsLogs[0]._id).toBe("gps_in_1");
  });

  it("T037: GPS mutation guards (anti-spoofing) - driver cannot mark other driver's VPN", async () => {
    const ctx = createBaseCtx();

    const gpsLog = {
      _id: "gps_2",
      driverId: "driver_other",
      timestamp: Date.now(),
      coordinates: { lat: 14.5995, lng: 120.9842 },
    };
    ctx.db.get.mockResolvedValueOnce(gpsLog);

    const mutationDef = markVPNDetected as unknown as {
      handler: (ctx: any, args: any) => Promise<any>;
    };

    await expect(
      mutationDef.handler(ctx, {
        gpsLogId: "gps_2",
        detectedAt: Date.now(),
        vpnInfo: { isActive: true, type: "OpenVPN" },
      })
    ).rejects.toThrow(/Drivers can only mark their own GPS logs/i);

    expect(ctx.db.patch).not.toHaveBeenCalled();
  });
});
