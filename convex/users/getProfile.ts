import { v } from "convex/values";
import { query } from "../_generated/server";

export default query({
  args: { userId: v.string() }, // Clerk User ID
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkUserId", args.userId))
      .first();

    return user;
  },
});
