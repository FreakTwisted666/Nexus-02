/**
 * Get Latest GPS Log Query
 *
 * Retrieves the most recent GPS log for a driver.
 * Used for displaying current driver location on maps and dashboards.
 *
 * @module convex/gps_logs/getLatest
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * Retrieves the most recent GPS log for a driver
 *
 * Returns the single most recent GPS log entry for the specified driver.
 * This is the primary query used for:
 * - Displaying driver location on the live operations map
 * - Showing driver current location in the driver app
 * - Determining if a driver is active
 *
 * @example
 * ```typescript
 * // Get latest GPS for a driver
 * const latest = await convex.query("gps_logs:getLatest", {
 *   driverId: "1234567890abcdef",
 * });
 *
 * // Returns the most recent GPS log or null if none exist
 * if (latest) {
 *   console.log("Driver location:", latest.coordinates);
 *   console.log("Last seen:", new Date(latest.timestamp));
 * }
 * ```
 */
export default query({
  args: {
    driverId: v.id("drivers"),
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

    // Step 4: Query the most recent GPS log for the driver
    const logs = await ctx.db
      .query("gps_logs")
      .withIndex("by_driver_time", (q) =>
        q.eq("driverId", args.driverId).order("desc")
      )
      .take(1);

    // Step 5: Return the most recent log or null
    return logs[0] ?? null;
  },
});
