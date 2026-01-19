/**
 * NEXUS Fleet Management Platform
 *
 * Query: Get Shipments by Driver
 *
 * Retrieves all shipments assigned to a specific driver. Used by:
 * - Driver App: Display assigned deliveries for the day
 * - Manager App: View driver workload and delivery history
 * - AI Workflows: Analyze driver performance metrics
 *
 * Auth: Driver (own shipments) or Manager/Admin (all company shipments)
 * Scoping: Results filtered by authenticated user's company
 */

import { v } from "convex/values";

import { query } from "../../_generated/server";
import { requireRole } from "../../lib/auth";

/**
 * List shipments assigned to a driver
 *
 * @param ctx - Convex query context
 * @param args.driverId - ID of the driver to get shipments for (optional for drivers)
 * @param args.status - Optional status filter (pending, in_transit, delivered, failed)
 * @returns Array of shipments assigned to the driver
 *
 * @example
 * ```typescript
 * // Manager getting all shipments for a driver
 * const driverShipments = await ctx.runQuery("shipments:queries:getByDriver", {
 *   driverId: "driver_123"
 * });
 *
 * // Driver getting their own active shipments
 * const myActive = await ctx.runQuery("shipments:queries:getByDriver", {
 *   status: "in_transit"
 * });
 * ```
 */
export default query({
  args: {
    driverId: v.optional(v.id("drivers")),
    status: v.optional(
      v.string()
    ),
  },
  handler: async (ctx, args) => {
    // Auth: Allow drivers (own data), managers, and admins
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // Determine target driver ID
    let targetDriverId = args.driverId;

    // If driver and no driverId specified, use their own profile
    if (user.role === "driver" && !targetDriverId) {
      const driverProfile = await ctx.runQuery("drivers:getByUserId", {
        userId: user.userId,
      });
      targetDriverId = driverProfile._id;
    }

    // If driver trying to access another driver's data, block it
    if (user.role === "driver" && args.driverId) {
      const driverProfile = await ctx.runQuery("drivers:getByUserId", {
        userId: user.userId,
      });
      if (driverProfile._id.toString() !== args.driverId.toString()) {
        throw new Error("Forbidden: Drivers can only access their own shipments");
      }
      targetDriverId = driverProfile._id;
    }

    // Validate driver exists and belongs to the same company
    if (targetDriverId) {
      const driver = await ctx.db.get(targetDriverId);
      if (!driver || driver.companyId !== user.companyId) {
        throw new Error("Driver not found or does not belong to your company");
      }
    }

    // Build query with indexes
    let query = ctx.db
      .query("shipments")
      .withIndex("by_company", (q) => q.eq("companyId", user.companyId));

    // Filter by driver if specified
    if (targetDriverId) {
      query = query.filter((q) => q.eq(q.field("driverId"), targetDriverId));
    }

    // Filter by status if specified
    if (args.status) {
      query = query.filter((q) => q.eq(q.field("status"), args.status));
    }

    const shipments = await query.order("desc").collect();

    return shipments;
  },
});
