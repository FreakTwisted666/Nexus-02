import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireAdmin } from "../lib/auth";

export default mutation({
  args: {
    userId: v.id("users"),
    newRole: v.string(),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);

    // Verify company match (Admin can only update users in their company)
    const userToUpdate = await ctx.db.get(args.userId);
    if (!userToUpdate) {
      throw new Error("User not found");
    }

    if (userToUpdate.companyId !== admin.companyId) {
      throw new Error("Cannot update user from another company");
    }

    await ctx.db.patch(args.userId, { role: args.newRole });
  },
});
