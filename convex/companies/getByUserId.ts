/**
 * NEXUS Companies Module - Query
 *
 * Get a company by user ID (Clerk user ID).
 * This is used to find the company a user belongs to.
 *
 * @module convex/companies
 */

import { v } from "convex/values";

import { query } from "../_generated/server";

/**
 * Get company by user ID
 *
 * Finds the company associated with a given user ID (Clerk user ID).
 * This is used throughout the app to scope data by company.
 *
 * The user-company relationship is determined by:
 * 1. If user is a driver: Look up driver by userId, return company
 * 2. If user is a manager/admin: Look up directly via users table (future)
 *
 * @param userId - Clerk user ID
 * @returns Company object or null
 *
 * @example
 * ```typescript
 * const company = await ctx.runQuery("companies:getByUserId", {
 *   userId: "user_abc123",
 * });
 * console.log(`Company: ${company.name}`);
 * ```
 */
export const getByUserId = query({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    // First, try to find the user as a driver
    const driver = await ctx.db
      .query("drivers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    if (driver) {
      // User is a driver, return their company
      const company = await ctx.db.get(driver.companyId);
      return company;
    }

    // Next, try to find the user in the system users table (managers/admins)
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkUserId", args.userId))
      .first();

    if (user) {
      const company = await ctx.db.get(user.companyId);
      return company;
    }

    return null;
  },
});
