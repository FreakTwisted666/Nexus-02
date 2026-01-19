import { v } from "convex/values";

import { query } from "../_generated/server";

/**
 * Retrieves a driver by ID
 *
 * Used for driver-specific data access and validation
 */
export default query({
  args: { id: v.id("drivers") },
  handler: async (ctx, args) => {
    const driver = await ctx.db.get(args.id);
    return driver;
  },
});
