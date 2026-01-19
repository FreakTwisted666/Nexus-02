/**
 * Get GPS Logs by Time Range Query
 *
 * Retrieves GPS logs within a specified time window.
 * Useful for analyzing driver activity during specific periods.
 *
 * @module convex/gps_logs/getByTimeRange
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * Retrieves GPS logs within a specified time range
 *
 * Returns GPS logs that were recorded between the start and end timestamps.
 * This is useful for:
 * - Analyzing driver activity during a specific shift
 * - Investigating incidents at a particular time
 * - Generating reports for a time period
 *
 * @example
 * ```typescript
 * // Get GPS logs for the last hour
 * const now = Date.now();
 * const logs = await convex.query("gps_logs:getByTimeRange", {
 *   driverId: "1234567890abcdef",
 *   startTime: now - 60 * 60 * 1000, // 1 hour ago
 *   endTime: now,
 * });
 *
 * // Get GPS logs for a specific date
 * const logs = await convex.query("gps_logs:getByTimeRange", {
 *   driverId: "1234567890abcdef",
 *   startTime: new Date("2025-01-15T00:00:00").getTime(),
 *   endTime: new Date("2025-01-15T23:59:59").getTime(),
 * });
 * ```
 */
export default query({
  args: {
    driverId: v.id("drivers"),
    startTime: v.number(),
    endTime: v.number(),
  },

  handler: async (ctx, args) => {
    // Step 1: Authenticate user
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // Step 2: For drivers, verify they're requesting their own logs
    if (user.role === "driver") {
      const driverProfile = await ctx.runQuery("drivers:getByUserId", {
        userId: user.userId,
      });

      if (!driverProfile || driverProfile._id !== args.driverId) {
        throw new Error(
          "Forbidden: Drivers can only access their own GPS logs"
        );
      }
    }

    // Step 3: For managers and admins, verify driver is in their company
    if (user.role === "manager" || user.role === "admin") {
      const driverProfile = await ctx.db.get(args.driverId);

      if (!driverProfile) {
        throw new Error("Driver not found");
      }

      if (driverProfile.companyId !== user.companyId) {
        throw new Error(
          "Forbidden: Driver does not belong to your company"
        );
      }
    }

    // Step 4: Validate time range
    if (args.startTime >= args.endTime) {
      throw new Error("Start time must be before end time");
    }

    const timeRange = args.endTime - args.startTime;

    // Limit time range to maximum 30 days
    if (timeRange > 30 * 24 * 60 * 60 * 1000) {
      throw new Error("Time range cannot exceed 30 days");
    }

    // Step 5: Query GPS logs for the driver
    // Note: We need to filter by time range after fetching since
    // the index is by driver and timestamp, not a range query
    const allLogs = await ctx.db
      .query("gps_logs")
      .withIndex("by_driver_time", (q) =>
        q.eq("driverId", args.driverId).order("desc")
      )
      .take(1000); // Maximum 1000 logs to prevent performance issues

    // Step 6: Filter by time range
    const filteredLogs = allLogs.filter(
      (log) => log.timestamp >= args.startTime && log.timestamp <= args.endTime
    );

    return filteredLogs;
  },
});
