/**
 * Batch GPS Log Points Mutation
 *
 * Accepts multiple GPS data points in a single mutation for efficient
 * batch processing. Useful for syncing GPS logs when connectivity is restored.
 *
 * @module convex/gps_logs/batchLogGPSPoints
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";
import { requireRole } from "../lib/auth";

import { detectTeleportation } from "./haversine";
import {
  validateGPSLog,
  validateOptionalFields,
  isAccuracyAcceptable,
} from "./validation";

/**
 * Batch logs multiple GPS points from a driver
 *
 * This mutation processes an array of GPS points, validates each one,
 * checks for teleportation between consecutive points, and stores them
 * in the database.
 *
 * Use cases:
 * - Driver app syncing cached GPS logs when connectivity restored
 * - Backfilling historical GPS data
 * - Batch uploads from IoT tracking devices
 *
 * The points should be ordered by timestamp (oldest first) for accurate
 * teleportation detection.
 *
 * @example
 * ```typescript
 * // From driver app after offline period
 * await convex.mutation("gps_logs:batchLog", {
 *   logs: [
 *     {
 *       lat: 14.5995,
 *       lng: 120.9842,
 *       timestamp: Date.now() - 60000, // 1 minute ago
 *       accuracy: 10,
 *       speed: 5.5,
 *     },
 *     {
 *       lat: 14.6045,
 *       lng: 120.9892,
 *       timestamp: Date.now() - 30000, // 30 seconds ago
 *       accuracy: 12,
 *       speed: 8.2,
 *     },
 *   ],
 * });
 * ```
 */
export default mutation({
  args: {
    logs: v.array(
      v.object({
        lat: v.number(),
        lng: v.number(),
        timestamp: v.number(),
        accuracy: v.number(),
        speed: v.optional(v.number()),
        heading: v.optional(v.number()),
        isMockLocation: v.optional(v.boolean()),
        isVPNDetected: v.optional(v.boolean()),
        batteryLevel: v.optional(v.number()),
      })
    ),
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

    // Step 3: Validate input
    if (!args.logs || args.logs.length === 0) {
      throw new Error("At least one GPS log is required");
    }

    if (args.logs.length > 100) {
      throw new Error("Maximum 100 GPS logs can be batched at once");
    }

    // Step 4: Sort logs by timestamp to ensure correct order
    const sortedLogs = [...args.logs].sort((a, b) => a.timestamp - b.timestamp);

    // Step 5: Validate all GPS logs
    const validationErrors: string[] = [];

    for (let i = 0; i < sortedLogs.length; i++) {
      const log = sortedLogs[i];

      const validation = validateGPSLog({
        lat: log.lat,
        lng: log.lng,
        timestamp: log.timestamp,
        accuracy: log.accuracy,
      });

      if (!validation.isValid) {
        validationErrors.push(`Log ${i}: ${validation.error}`);
      }

      const optionalValidation = validateOptionalFields(
        log.speed,
        log.heading,
        log.batteryLevel
      );

      if (!optionalValidation.isValid) {
        validationErrors.push(`Log ${i} (optional): ${optionalValidation.error}`);
      }
    }

    if (validationErrors.length > 0) {
      throw new Error(`GPS validation failed:\n${validationErrors.join("\n")}`);
    }

    // Step 6: Get the most recent GPS point before this batch
    const previousLogs = await ctx.db
      .query("gps_logs")
      .withIndex("by_driver_time", (q) =>
        q.eq("driverId", driverId).order("desc")
      )
      .take(1);

    const previousLog = previousLogs[0];

    // Step 7: Process each GPS log
    const results: {
      gpsLogId: string;
      timestamp: number;
      teleportationDetected: boolean;
    }[] = [];

    let lastLog = previousLog;
    let totalTeleportationIncidents = 0;

    for (const log of sortedLogs) {
      // Check for teleportation if we have a previous point
      let teleportationDetected = false;

      if (lastLog) {
        const timeDiff = log.timestamp - lastLog.timestamp;

        // Only check if time difference is reasonable
        if (timeDiff >= 10000 && timeDiff <= 3600000) {
          const teleportationResult = detectTeleportation(
            lastLog.coordinates.lat,
            lastLog.coordinates.lng,
            log.lat,
            log.lng,
            timeDiff,
            200 // 200 km/h threshold
          );

          if (teleportationResult.isTeleportation) {
            teleportationDetected = true;
            totalTeleportationIncidents++;

            // Create exception record for teleportation
            await ctx.db.insert("exceptions", {
              companyId: user.companyId,
              type: "teleportation",
              severity:
                teleportationResult.confidence === "HIGH" ? "HIGH" : "MEDIUM",
              resolved: false,
              relatedEntityType: "driver",
              relatedEntityId: driverId.toString(),
              detectedByAI: true,
              aiConfidence:
                teleportationResult.confidence === "HIGH" ? 0.95 : 0.75,
              description: `Teleportation detected: ${teleportationResult.evidence}`,
              evidence: {
                gpsLogIds: lastLog ? [lastLog._id] : [],
                metadata: {
                  previousLocation: lastLog ? lastLog.coordinates : { lat: 0, lng: 0 },
                  newLocation: { lat: log.lat, lng: log.lng },
                  speedKmh: teleportationResult.speedKmh,
                  distanceKm: teleportationResult.distanceKm,
                  timeSeconds: teleportationResult.timeSeconds,
                  confidence: teleportationResult.confidence,
                },
              },
              createdAt: Date.now(),
            });
          }
        }
      }

      // Insert the GPS log
      const gpsLogId = await ctx.db.insert("gps_logs", {
        driverId,
        timestamp: log.timestamp,
        coordinates: {
          lat: log.lat,
          lng: log.lng,
        },
        accuracy: log.accuracy,
        speed: log.speed,
        heading: log.heading,
        isMockLocation: log.isMockLocation ?? false,
        isVPNDetected: log.isVPNDetected ?? false,
        batteryLevel: log.batteryLevel,
      });

      results.push({
        gpsLogId: gpsLogId.toString(),
        timestamp: log.timestamp,
        teleportationDetected,
      });

      // Update last log for next iteration
      lastLog = await ctx.db.get(gpsLogId);
    }

    // Step 8: Update driver's current location to the most recent log
    if (sortedLogs.length > 0) {
      const mostRecentLog = sortedLogs[sortedLogs.length - 1];
      await ctx.db.patch(driverId, {
        currentLocation: {
          lat: mostRecentLog.lat,
          lng: mostRecentLog.lng,
          timestamp: mostRecentLog.timestamp,
          accuracy: mostRecentLog.accuracy,
        },
      });
    }

    // Step 9: Update driver's fraud incidents count if any teleportation detected
    if (totalTeleportationIncidents > 0) {
      const currentFraudIncidents =
        driverProfile.performanceMetrics.fraudIncidents || 0;
      await ctx.db.patch(driverId, {
        performanceMetrics: {
          completionRate: driverProfile.performanceMetrics.completionRate,
          avgDeliveryTime: driverProfile.performanceMetrics.avgDeliveryTime,
          fraudIncidents: currentFraudIncidents + totalTeleportationIncidents,
        },
      });
    }

    // Step 10: Create audit log
    await ctx.runMutation("audit_logs:create", {
      companyId: user.companyId,
      userId: user.userId,
      userRole: user.role,
      action: "gps_batch_logged",
      entityType: "gps_log",
      entityId: driverId.toString(),
      metadata: {
        driverId: driverId.toString(),
        logCount: sortedLogs.length,
        teleportationIncidents: totalTeleportationIncidents,
      },
      timestamp: Date.now(),
    });

    // Return summary of results
    return {
      success: true,
      processed: results.length,
      teleportationIncidents: totalTeleportationIncidents,
      logs: results,
    };
  },
});
