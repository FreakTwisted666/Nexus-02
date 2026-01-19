/**
 * NEXUS Fleet Management Platform
 *
 * Query: Get Exception by ID
 *
 * Retrieves a single exception record with full details including
 * related GPS logs and driver information.
 *
 * Auth: Managers and Admins only
 * Scoping: Can only access exceptions from the user's company
 */

import { v } from "convex-values";

import { query } from "../../_generated/server";
import { requireRole } from "../../lib/auth";

/**
 * Get exception details by ID
 *
 * @param ctx - Convex query context
 * @param args.exceptionId - Exception ID to fetch
 * @returns Exception record with related data or null if not found
 *
 * @example
 * ```typescript
 * const exception = await ctx.runQuery("exceptions:queries:getById", {
 *   exceptionId: "exception_123"
 * });
 * ```
 */
export default query({
  args: {
    exceptionId: v.id("exceptions"),
  },
  handler: async (ctx, args) => {
    // Auth: Require manager or admin
    const user = await requireRole(ctx, ["manager", "admin"]);

    // Fetch exception
    const exception = await ctx.db.get(args.exceptionId);
    if (!exception) {
      return null;
    }

    // Verify company access
    if (exception.companyId !== user.companyId) {
      throw new Error("Forbidden: Exception does not belong to your company");
    }

    // Fetch related driver if applicable
    let driver = null;
    if (exception.relatedEntityType === "driver" && exception.relatedEntityId) {
      driver = await ctx.db
        .query("drivers")
        .withIndex("by_user", (q) => q.eq("userId", exception.relatedEntityId))
        .first();
    }

    // Fetch related shipment if applicable
    let shipment = null;
    if (exception.shipmentId) {
      shipment = await ctx.db.get(exception.shipmentId);
    }

    return {
      ...exception,
      driver,
      shipment,
    };
  },
});
