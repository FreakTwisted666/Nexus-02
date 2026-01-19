/**
 * NEXUS Fleet Management Platform
 *
 * Query: Get Shipment by ID
 *
 * Retrieves a single shipment by its ID with full details including:
 * - Pickup and delivery coordinates
 * - Time windows
 * - Package details
 * - Assigned driver (if any)
 * - POD data (if delivered)
 * - AI metadata (dispatch recommendations, exceptions)
 *
 * Auth: Driver (own shipments) or Manager/Admin (all company shipments)
 * Scoping: Validates shipment belongs to user's company
 */

import { v } from "convex/values";

import { query } from "../../_generated/server";
import { requireCompanyShipment } from "../../lib/auth";

/**
 * Get a single shipment by ID
 *
 * @param ctx - Convex query context
 * @param args.id - Shipment ID to retrieve
 * @returns Complete shipment object or null if not found
 *
 * @example
 * ```typescript
 * const shipment = await ctx.runQuery("shipments:queries:getById", {
 *   id: "shipment_123"
 * });
 * ```
 */
export default query({
  args: {
    id: v.id("shipments"),
  },
  handler: async (ctx, args) => {
    // Use requireCompanyShipment for auth + company scoping + driver ownership check
    const shipment = await requireCompanyShipment(ctx, args.id);

    return shipment;
  },
});
