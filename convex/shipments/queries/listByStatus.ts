/**
 * NEXUS Fleet Management Platform
 *
 * Query: List Shipments by Status
 *
 * Retrieves shipments filtered by delivery status. This is used by:
 * - DashboardScreen: Show active routes summary
 * - ExceptionCenterScreen: Show failed/exception deliveries
 * - RouteScreen: Get driver's pending pickups and deliveries
 * - AI Workflows: Analyze delivery success rates
 *
 * Status values:
 * - pending: Awaiting driver assignment
 * - assigned: Driver assigned but not yet picked up
 * - in_transit: Picked up, en route to delivery
 * - delivered: Successfully delivered with POD
 * - failed: Delivery failed (exception)
 * - cancelled: Shipment cancelled
 *
 * Auth: Driver (own shipments) or Manager/Admin (all company shipments)
 * Scoping: Results filtered by authenticated user's company
 */

import { v } from "convex/values";

import { query } from "../../_generated/server";
import { requireRole } from "../../lib/auth";

/**
 * List shipments by delivery status
 *
 * @param ctx - Convex query context
 * @param args.status - Status to filter by
 * @param args.driverId - Optional driver ID filter (for managers viewing specific driver)
 * @returns Array of shipments with the specified status
 *
 * @example
 * ```typescript
 * // Get all in-transit shipments for company (manager view)
 * const active = await ctx.runQuery("shipments:queries:listByStatus", {
 *   status: "in_transit"
 * });
 *
 * // Get driver's pending pickups (driver view)
 * const pending = await ctx.runQuery("shipments:queries:listByStatus", {
 *   status: "assigned"
 * });
 *
 * // Get failed deliveries for exception center (manager view)
 * const failed = await ctx.runQuery("shipments:queries:listByStatus", {
 *   status: "failed"
 * });
 * ```
 */
export default query({
  args: {
    status: v.string(),
    driverId: v.optional(v.id("drivers")),
  },
  handler: async (ctx, args) => {
    // Auth: Allow drivers (own data), managers, and admins
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // Build base query with company and status
    let query = ctx.db
      .query("shipments")
      .withIndex("by_company", (q) =>
        q
          .eq("companyId", user.companyId)
          .eq("status", args.status as any)
      );

    // Drivers can only see their own shipments
    if (user.role === "driver") {
      const driverProfile = await ctx.runQuery("drivers:getByUserId", {
        userId: user.userId,
      });

      query = query.filter((q) =>
        q.eq(q.field("driverId"), driverProfile._id)
      );
    }
    // Managers can filter by specific driver
    else if (user.role === "manager" || user.role === "admin") {
      if (args.driverId) {
        // Verify driver belongs to same company
        const driver = await ctx.db.get(args.driverId);
        if (!driver || driver.companyId !== user.companyId) {
          throw new Error("Driver not found or does not belong to your company");
        }

        query = query.filter((q) => q.eq(q.field("driverId"), args.driverId));
      }
    }

    const shipments = await query.order("desc").collect();

    return shipments;
  },
});
