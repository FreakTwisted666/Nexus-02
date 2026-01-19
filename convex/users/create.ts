import { v } from "convex/values";
import { mutation } from "../_generated/server";

export default mutation({
  args: {
    clerkUserId: v.string(),
    name: v.string(),
    email: v.string(),
    role: v.string(), // "admin" | "manager" | "driver"
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    // Check if user already exists
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkUserId", args.clerkUserId))
      .first();

    if (existingUser) {
      return existingUser._id;
    }

    const userId = await ctx.db.insert("users", {
      clerkUserId: args.clerkUserId,
      name: args.name,
      email: args.email,
      role: args.role,
      companyId: args.companyId,
      createdAt: Date.now(),
    });

    return userId;
  },
});
