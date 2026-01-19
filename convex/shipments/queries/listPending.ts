/**
 * NEXUS Fleet Management Platform
 *
 * Query: List Pending Shipments
 *
 * Retrieves all unassigned shipments for a company that are awaiting
 * driver assignment. This is used by the Manager App's ShipmentListScreen
 * and the AI auto-dispatch workflow.
 *
 * Auth: Requires manager or admin role
 * Scoping: Results filtered by authenticated user's company
 */

import { query } from "../../_generated/server";
import { requireManager } from "../../lib/auth";

/**
 * List all pending (unassigned) shipments for the company
 *
 * @param _ctx - Convex query context
 * @param _args - No arguments required (uses auth context)
 * @returns Array of pending shipments sorted by creation date (newest first)
 *
 * @example
 * ```typescript
 * const pendingShipments = await ctx.runQuery("shipments:queries:listPending");
 * // Returns: [{ _id, trackingNumber, pickupAddress, deliveryAddress, ... }]
 * ```
 */
export default query({
  args: {},
  handler: async (ctx, _args) => {
    // Enforce RBAC: Only managers/admins can view pending shipments
    const user = await requireManager(ctx);

    // Query for unassigned shipments in the user's company
    const pendingShipments = await ctx.db
      .query("shipments")
      .withIndex("by_company", (q) =>
        q
          .eq("companyId", user.companyId)
          .eq("status", "pending")
      )
      .order("desc")
      .collect();

    return pendingShipments;
  },
});
