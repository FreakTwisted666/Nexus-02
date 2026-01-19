/**
 * NEXUS Fleet Management Platform
 *
 * Query: List Shipments by Company
 *
 * Retrieves all shipments for a company with optional filtering.
 * This is the primary query for the Manager App's ShipmentListScreen
 * and dashboard views.
 *
 * Supports pagination, status filtering, and date range filtering
 * for efficient data retrieval in UI components.
 *
 * Auth: Requires manager or admin role
 * Scoping: Results filtered by authenticated user's company
 */

import { v } from "convex/values";

import { query } from "../../_generated/server";
import { requireManager } from "../../lib/auth";

/**
 * List all shipments for the company with optional filters
 *
 * @param ctx - Convex query context
 * @param args.status - Optional status filter
 * @param args.startDate - Optional start date filter (Unix timestamp)
 * @param args.endDate - Optional end date filter (Unix timestamp)
 * @param args.limit - Optional limit for pagination (default: 50)
 * @returns Array of shipments matching filters
 *
 * @example
 * ```typescript
 * // Get all shipments for today
 * const today = await ctx.runQuery("shipments:queries:listByCompany", {
 *   startDate: startOfDay,
 *   endDate: endOfDay
 * });
 *
 * // Get failed deliveries this week
 * const failed = await ctx.runQuery("shipments:queries:listByCompany", {
 *   status: "failed",
 *   startDate: oneWeekAgo
 * });
 * ```
 */
export default query({
  args: {
    status: v.optional(
      v.string()
    ),
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Enforce RBAC: Only managers/admins can view all company shipments
    const user = await requireManager(ctx);

    // Build base query
    let query = ctx.db
      .query("shipments")
      .withIndex("by_company", (q) => q.eq("companyId", user.companyId));

    // Apply status filter if provided
    if (args.status) {
      query = query.filter((q) => q.eq(q.field("status"), args.status));
    }

    // Apply date range filters if provided
    if (args.startDate || args.endDate) {
      query = query.filter((q) => {
        const shipment = q.field("createdAt");
        if (args.startDate) {
          shipment.gte(args.startDate);
        }
        if (args.endDate) {
          shipment.lte(args.endDate);
        }
        return true;
      });
    }

    // Apply limit for pagination
    const limit = args.limit ?? 50;
    const shipments = await query.order("desc").take(limit);

    return shipments;
  },
});
