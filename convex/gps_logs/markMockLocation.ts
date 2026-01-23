/**
 * Mark Mock Location Mutation
 *
 * Flags a specific GPS log as having a mock/fake location.
 * Used when the driver app detects mock location settings are enabled.
 *
 * @module convex/gps_logs/markMockLocation
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * Marks a GPS log as having a mock (fake) location
 *
 * This mutation is called when the driver app detects that mock location
 * settings are enabled on the device. It updates the GPS log record and
 * creates an exception for fraud monitoring.
 *
 * Mock locations are a serious fraud indicator as they allow drivers to
 * fake their GPS position, potentially leading to:
 * - False route completion claims
 * - GPS-based payment fraud
 * - Geofence bypass
 *
 * @example
 * ```typescript
 * // From driver app when mock location detected
 * await convex.mutation("gps_logs:markMockLocation", {
 *   gpsLogId: "1234567890abcdef",
 *   detectedAt: Date.now(),
 *   deviceInfo: {
 *     mockLocationEnabled: true,
 *     developerModeEnabled: true,
 *   },
 * });
 * ```
 */
export default mutation({
  args: {
    gpsLogId: v.id("gps_logs"),
    detectedAt: v.number(),
    deviceInfo: v.optional(
      v.object({
        mockLocationEnabled: v.optional(v.boolean()),
        developerModeEnabled: v.optional(v.boolean()),
        allowMockLocation: v.optional(v.boolean()),
      })
    ),
  },

  handler: async (ctx, args) => {
    // Step 1: Authenticate user
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // Step 2: Verify the GPS log exists
    const gpsLog = await ctx.db.get(args.gpsLogId);

    if (!gpsLog) {
      throw new Error("GPS log not found");
    }

    // Step 3: For drivers, verify they own this GPS log
    if (user.role === "driver") {
      const driverProfile = await ctx.runQuery("drivers:getByUserId", {
        userId: user.userId,
      });

      if (!driverProfile || driverProfile._id !== gpsLog.driverId) {
        throw new Error(
          "Forbidden: Drivers can only mark their own GPS logs"
        );
      }
    }

    // Step 4: Update the GPS log to mark mock location
    await ctx.db.patch(args.gpsLogId, {
      isMockLocation: true,
    });

    // Step 5: Get driver profile for company ID
    const driverProfile = await ctx.db.get(gpsLog.driverId);

    if (!driverProfile) {
      throw new Error("Driver profile not found");
    }

    // Step 6: Create exception record for mock location
    const exceptionId = await ctx.db.insert("exceptions", {
      companyId: driverProfile.companyId,
      type: "mock_location",
      severity: "HIGH", // Mock location is always HIGH severity
      resolved: false,
      relatedEntityType: "driver",
      relatedEntityId: gpsLog.driverId.toString(),
      detectedByAI: false, // Detected by client-side check
      description: "Mock location detected on driver device",
      evidence: {
        gpsLogIds: [args.gpsLogId],
        metadata: {
          detectedAt: args.detectedAt,
          location: gpsLog.coordinates,
          timestamp: gpsLog.timestamp,
          deviceInfo: args.deviceInfo,
        },
      },
      createdAt: Date.now(),
    });

    // Step 7: Update driver's fraud incidents count
    const currentFraudIncidents =
      driverProfile.performanceMetrics.fraudIncidents || 0;
    await ctx.db.patch(gpsLog.driverId, {
      performanceMetrics: {
        completionRate: driverProfile.performanceMetrics.completionRate,
        avgDeliveryTime: driverProfile.performanceMetrics.avgDeliveryTime,
        fraudIncidents: currentFraudIncidents + 1,
      },
    });

    // Step 8: Create audit log
    await ctx.runMutation("audit_logs:create", {
      companyId: driverProfile.companyId,
      userId: user.userId,
      userRole: user.role,
      action: "gps_marked_mock",
      entityType: "gps_log",
      entityId: args.gpsLogId.toString(),
      metadata: {
        driverId: gpsLog.driverId.toString(),
        detectedAt: args.detectedAt,
        deviceInfo: args.deviceInfo,
        exceptionId: exceptionId.toString(),
      },
      timestamp: Date.now(),
    });

    return {
      success: true,
      exceptionId: exceptionId.toString(),
      message: "GPS log marked as mock location and exception created",
    };
  },
});
