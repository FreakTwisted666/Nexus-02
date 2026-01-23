/**
 * Mark VPN Detected Mutation
 *
 * Flags a GPS log as being captured while a VPN was active.
 * VPN detection is critical for preventing location spoofing fraud.
 *
 * @module convex/gps_logs/markVPNDetected
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * Marks a GPS log as having VPN detected
 *
 * This mutation is called when the driver app detects that a VPN or proxy
 * is active on the device. VPNs can be used to spoof GPS location and
 * bypass geofence restrictions.
 *
 * VPN detection is a critical fraud prevention measure because:
 * - VPNs can route traffic through different geographic locations
 * - Some VPN services include GPS spoofing capabilities
 * - VPN use violates the security policy for fleet tracking
 *
 * When VPN is detected, the driver app should prevent route start and
 * alert the fleet manager immediately.
 *
 * @example
 * ```typescript
 * // From driver app when VPN detected on startup
 * await convex.mutation("gps_logs:markVPNDetected", {
 *   gpsLogId: "1234567890abcdef",
 *   detectedAt: Date.now(),
 *   vpnInfo: {
 *     isActive: true,
 *     type: "OpenVPN",
 *     serverLocation: "Singapore",
 *   },
 * });
 * ```
 */
export default mutation({
  args: {
    gpsLogId: v.id("gps_logs"),
    detectedAt: v.number(),
    vpnInfo: v.optional(
      v.object({
        isActive: v.boolean(),
        type: v.optional(v.string()),
        serverLocation: v.optional(v.string()),
        tunnelType: v.optional(v.string()),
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

    // Step 4: Update the GPS log to mark VPN detected
    await ctx.db.patch(args.gpsLogId, {
      isVPNDetected: true,
    });

    // Step 5: Get driver profile for company ID
    const driverProfile = await ctx.db.get(gpsLog.driverId);

    if (!driverProfile) {
      throw new Error("Driver profile not found");
    }

    // Step 6: Create exception record for VPN detection
    const exceptionId = await ctx.db.insert("exceptions", {
      companyId: driverProfile.companyId,
      type: "vpn_detected",
      severity: "HIGH", // VPN is always HIGH severity
      resolved: false,
      relatedEntityType: "driver",
      relatedEntityId: gpsLog.driverId.toString(),
      detectedByAI: false, // Detected by client-side check
      description: "VPN or proxy detected on driver device",
      evidence: {
        gpsLogIds: [args.gpsLogId],
        metadata: {
          detectedAt: args.detectedAt,
          location: gpsLog.coordinates,
          timestamp: gpsLog.timestamp,
          vpnInfo: args.vpnInfo,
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
      action: "gps_marked_vpn",
      entityType: "gps_log",
      entityId: args.gpsLogId.toString(),
      metadata: {
        driverId: gpsLog.driverId.toString(),
        detectedAt: args.detectedAt,
        vpnInfo: args.vpnInfo,
        exceptionId: exceptionId.toString(),
      },
      timestamp: Date.now(),
    });

    return {
      success: true,
      exceptionId: exceptionId.toString(),
      message: "GPS log marked as VPN detected and exception created",
    };
  },
});
