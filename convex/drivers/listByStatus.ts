/**
 * NEXUS Fleet Management Platform
 *
 * Query: List Drivers by Status
 *
 * Retrieves all drivers for a company filtered by status.
 * Used by AI tools to get active drivers for dispatch optimization.
 *
 * Auth: Requires manager or admin role
 * Scoping: Results filtered by authenticated user's company
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireManager } from "../lib/auth";

/**
 * List all drivers for the company with a specific status
 *
 * @param ctx - Convex query context
 * @param args.companyId - Company ID to filter by
 * @param args.status - Driver status to filter (active, on_route, offline, suspended)
 * @returns Array of drivers with the specified status
 *
 * @example
 * ```typescript
 * const activeDrivers = await ctx.runQuery("drivers:listByStatus", {
 *   companyId: "comp_123",
 *   status: "active"
 * });
 * ```
 */
export default query({
  args: {
    companyId: v.id("companies"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    // Enforce RBAC: Only managers/admins can list drivers by status
    const user = await requireManager(ctx);

    // Verify the company ID matches the user's company
    if (user.companyId !== args.companyId) {
      throw new Error("Forbidden: Cannot access drivers from other companies");
    }

    // Query drivers by company and status
    const drivers = await ctx.db
      .query("drivers")
      .withIndex("by_status", (q) =>
        q
          .eq("companyId", args.companyId)
          .eq("status", args.status)
      )
      .collect();

    return drivers;
  },
});
