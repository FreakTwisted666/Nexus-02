/**
 * GPS Log Point Mutation
 *
 * Accepts a single GPS data point from the driver app, validates it,
 * checks for teleportation fraud, and stores it in the database.
 *
 * @module convex/gps_logs/logGPSPoint
 */

import { v } from "convex/values";

import type { Id } from "../_generated/dataModel";
import { mutation } from "../_generated/server";
import { requireRole } from "../lib/auth";

import { detectTeleportation } from "./haversine";
import {
  validateGPSLog,
  validateOptionalFields,
  isAccuracyAcceptable,
} from "./validation";

interface TeleportationEvidence {
  previousLogId: Id<"gps_logs">;
  previousLocation: { lat: number; lng: number };
  newLocation: { lat: number; lng: number };
  speedKmh: number;
  distanceKm: number;
  timeSeconds: number;
  confidence: string;
  evidence: string;
}

/**
 * Logs a single GPS point from a driver
 *
 * This mutation:
 * 1. Validates the authenticated user is a driver
 * 2. Validates GPS coordinates, timestamp, and accuracy
 * 3. Retrieves the driver's most recent GPS point
 * 4. Calculates speed between points to detect teleportation
 * 5. Creates an exception record if teleportation is detected
 * 6. Stores the GPS log in the database
 *
 * Drivers can only log their own GPS data. The driver ID is derived
 * from their authentication token.
 *
 * @example
 * ```typescript
 * // From driver app
 * await convex.mutation("gps_logs:log", {
 *   lat: 14.5995,
 *   lng: 120.9842,
 *   timestamp: Date.now(),
 *   accuracy: 10,
 *   speed: 5.5,
 *   heading: 90,
 *   batteryLevel: 85,
 * });
 * ```
 */
export default mutation({
  args: {
    lat: v.number(),
    lng: v.number(),
    timestamp: v.number(),
    accuracy: v.number(),
    speed: v.optional(v.number()),
    heading: v.optional(v.number()),
    isMockLocation: v.optional(v.boolean()),
    isVPNDetected: v.optional(v.boolean()),
    batteryLevel: v.optional(v.number()),
  },

  handler: async (ctx, args) => {
    // Step 1: Authenticate user and get driver profile
    const user = await requireRole(ctx, ["driver"]);

    // Step 2: Get the driver's profile ID
    const driverProfile = await ctx.runQuery("drivers:getByUserId", {
      userId: user.userId,
    });

    if (!driverProfile) {
      throw new Error("Driver profile not found");
    }

    const driverId = driverProfile._id;

    // Step 3: Validate GPS log data
    const validation = validateGPSLog({
      lat: args.lat,
      lng: args.lng,
      timestamp: args.timestamp,
      accuracy: args.accuracy,
    });

    if (!validation.isValid) {
      throw new Error(`GPS validation failed: ${validation.error}`);
    }

    // Step 4: Validate optional fields
    const optionalValidation = validateOptionalFields(
      args.speed,
      args.heading,
      args.batteryLevel
    );

    if (!optionalValidation.isValid) {
      throw new Error(`Optional fields validation failed: ${optionalValidation.error}`);
    }

    // Step 5: Check if accuracy is acceptable
    if (!isAccuracyAcceptable(args.accuracy)) {
      // Log a warning but still accept the data
      console.warn(
        `GPS accuracy ${args.accuracy}m is poor for driver ${driverId}`
      );
    }

    // Step 6: Get the most recent GPS point for this driver
    const previousLogs = await ctx.db
      .query("gps_logs")
      .withIndex("by_driver_time", (q) =>
        q.eq("driverId", driverId).order("desc")
      )
      .take(1);

    const previousLog = previousLogs[0];

    // Step 7: Check for teleportation if we have a previous point
    let teleportationDetected = false;
    let teleportationEvidence: TeleportationEvidence | null = null;

    if (previousLog) {
      const timeDiff = args.timestamp - previousLog.timestamp;

      // Only check if time difference is reasonable (not too small, not too large)
      if (timeDiff >= 10000 && timeDiff <= 3600000) {
        // Between 10 seconds and 1 hour
        const teleportationResult = detectTeleportation(
          previousLog.coordinates.lat,
          previousLog.coordinates.lng,
          args.lat,
          args.lng,
          timeDiff,
          200 // 200 km/h threshold
        );

        if (teleportationResult.isTeleportation) {
          teleportationDetected = true;
          teleportationEvidence = {
            previousLogId: previousLog._id,
            previousLocation: previousLog.coordinates,
            newLocation: { lat: args.lat, lng: args.lng },
            speedKmh: teleportationResult.speedKmh,
            distanceKm: teleportationResult.distanceKm,
            timeSeconds: teleportationResult.timeSeconds,
            confidence: teleportationResult.confidence,
            evidence: teleportationResult.evidence,
          };

          // Step 8: Create exception record for teleportation
          await ctx.db.insert("exceptions", {
            companyId: user.companyId,
            type: "teleportation",
            severity: teleportationResult.confidence === "HIGH" ? "HIGH" : "MEDIUM",
            resolved: false,
            relatedEntityType: "driver",
            relatedEntityId: driverId.toString(),
            detectedByAI: true,
            aiConfidence: teleportationResult.confidence === "HIGH" ? 0.95 : 0.75,
            description: `Teleportation detected: ${teleportationResult.evidence}`,
            evidence: {
              gpsLogIds: [previousLog._id],
              metadata: teleportationEvidence,
            },
            createdAt: Date.now(),
          });

          // Update driver's fraud incidents count
          const currentFraudIncidents =
            driverProfile.performanceMetrics.fraudIncidents || 0;
          await ctx.db.patch(driverId, {
            performanceMetrics: {
              completionRate: driverProfile.performanceMetrics.completionRate,
              avgDeliveryTime: driverProfile.performanceMetrics.avgDeliveryTime,
              fraudIncidents: currentFraudIncidents + 1,
            },
          });
        }
      }
    }

    // Step 9: Insert the GPS log
    const gpsLogId = await ctx.db.insert("gps_logs", {
      driverId,
      timestamp: args.timestamp,
      coordinates: {
        lat: args.lat,
        lng: args.lng,
      },
      accuracy: args.accuracy,
      speed: args.speed,
      heading: args.heading,
      isMockLocation: args.isMockLocation ?? false,
      isVPNDetected: args.isVPNDetected ?? false,
      batteryLevel: args.batteryLevel,
    });

    // Step 10: Update driver's current location
    await ctx.db.patch(driverId, {
      currentLocation: {
        lat: args.lat,
        lng: args.lng,
        timestamp: args.timestamp,
        accuracy: args.accuracy,
      },
    });

    // Step 11: Create audit log
    await ctx.runMutation("audit_logs:create", {
      companyId: user.companyId,
      userId: user.userId,
      userRole: user.role,
      action: "gps_logged",
      entityType: "gps_log",
      entityId: gpsLogId.toString(),
      metadata: {
        driverId: driverId.toString(),
        teleportationDetected,
        accuracy: args.accuracy,
        isMockLocation: args.isMockLocation ?? false,
        isVPNDetected: args.isVPNDetected ?? false,
      },
      timestamp: Date.now(),
    });

    // Return result with teleportation status
    return {
      success: true,
      gpsLogId: gpsLogId.toString(),
      teleportationDetected,
      teleportationEvidence,
    };
  },
});
