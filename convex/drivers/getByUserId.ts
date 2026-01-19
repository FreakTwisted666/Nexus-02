import { v } from "convex/values";

import { query } from "../_generated/server";

/**
 * Retrieves a driver profile by Clerk user ID
 *
 * Used by authentication module to resolve company membership
 * and user profile information.
 */
export default query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const driver = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    return driver;
  },
});
