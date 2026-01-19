/**
 * Get GPS Logs by Driver Query
 *
 * Retrieves GPS logs for a specific driver, with optional limits
 * and filtering. Used for displaying driver location history and
 * analyzing movement patterns.
 *
 * @module convex/gps_logs/getByDriver
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * Retrieves GPS logs for a specific driver
 *
 * Returns GPS logs for the specified driver, ordered by timestamp
 * (most recent first). Drivers can only access their own logs,
 * while managers and admins can access logs for any driver in their company.
 *
 * @example
 * ```typescript
 * // Driver getting their own recent GPS logs
 * const logs = await convex.query("gps_logs:getByDriver", {
 *   driverId: "1234567890abcdef",
 *   limit: 50,
 * });
 *
 * // Manager getting a driver's GPS logs
 * const logs = await convex.query("gps_logs:getByDriver", {
 *   driverId: "1234567890abcdef",
 *   limit: 100,
 * });
 * ```
 */
export default query({
  args: {
    driverId: v.id("drivers"),
    limit: v.optional(v.number()),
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

    // Step 4: Set default limit
    const limit = args.limit ?? 50;

    // Step 5: Validate limit
    if (limit <= 0 || limit > 1000) {
      throw new Error("Limit must be between 1 and 1000");
    }

    // Step 6: Query GPS logs for the driver
    const logs = await ctx.db
      .query("gps_logs")
      .withIndex("by_driver_time", (q) =>
        q.eq("driverId", args.driverId).order("desc")
      )
      .take(limit);

    return logs;
  },
});
