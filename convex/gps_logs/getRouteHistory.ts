/**
 * Get Route History Query
 *
 * Retrieves GPS trail for a specific route.
 * Used for visualizing the actual path taken by a driver.
 *
 * @module convex/gps_logs/getRouteHistory
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * Retrieves GPS trail for a specific route
 *
 * Returns all GPS logs recorded during a route, ordered by timestamp.
 * This provides the complete trail of the driver's actual path, which can
 * be used for:
 * - Visualizing the route on a map
 * - Comparing planned vs actual routes
 * - Analyzing driver behavior and route adherence
 * - Investigating delivery issues or delays
 *
 * @example
 * ```typescript
 * // Get GPS trail for a completed route
 * const trail = await convex.query("gps_logs:getRouteHistory", {
 *   routeId: "1234567890abcdef",
 * });
 *
 * // Returns array of GPS points forming the trail
 * trail.forEach((point) => {
 *   console.log(`${point.coordinates.lat}, ${point.coordinates.lng} at ${new Date(point.timestamp)}`);
 * });
 * ```
 */
export default query({
  args: {
    routeId: v.id("routes"),
  },

  handler: async (ctx, args) => {
    // Step 1: Authenticate user
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // Step 2: Get the route
    const route = await ctx.db.get(args.routeId);

    if (!route) {
      throw new Error("Route not found");
    }

    // Step 3: Verify route belongs to user's company
    if (route.companyId !== user.companyId) {
      throw new Error("Forbidden: Route does not belong to your company");
    }

    // Step 4: For drivers, verify they own this route
    if (user.role === "driver") {
      const driverProfile = await ctx.runQuery("drivers:getByUserId", {
        userId: user.userId,
      });

      if (!driverProfile || driverProfile._id !== route.driverId) {
        throw new Error(
          "Forbidden: Drivers can only access their own routes"
        );
      }
    }

    // Step 5: Determine time range from route
    const startTime = route.startTime ?? Date.now();
    const endTime = route.endTime ?? Date.now();

    // Step 6: Query GPS logs for the driver during the route time period
    const allLogs = await ctx.db
      .query("gps_logs")
      .withIndex("by_driver_time", (q) =>
        q.eq("driverId", route.driverId).order("asc")
      )
      .take(1000); // Maximum 1000 logs per route

    // Step 7: Filter logs by route time range
    const routeLogs = allLogs.filter(
      (log) => log.timestamp >= startTime && log.timestamp <= endTime
    );

    // Step 8: Return the GPS trail
    return {
      routeId: args.routeId,
      driverId: route.driverId,
      startTime,
      endTime,
      gpsLogs: routeLogs,
      totalPoints: routeLogs.length,
    };
  },
});
