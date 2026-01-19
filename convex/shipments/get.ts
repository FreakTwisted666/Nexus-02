import { v } from "convex/values";

import { query } from "../_generated/server";

/**
 * Retrieves a shipment by ID
 *
 * Used for shipment access validation and data retrieval
 */
export default query({
  args: { id: v.id("shipments") },
  handler: async (ctx, args) => {
    const shipment = await ctx.db.get(args.id);
    return shipment;
  },
});
