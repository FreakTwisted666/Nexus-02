/**
 * Customers - Get Query
 *
 * Retrieves a single customer by ID.
 *
 * @module convex/customers/get
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * Get customer by ID
 */
export const get = query({
  args: {
    id: v.id("customers"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin", "driver"]);

    const customer = await ctx.db.get(args.id);
    return customer;
  },
});

/**
 * Get customer by phone number (for lookups)
 */
export const getByPhone = query({
  args: {
    companyId: v.id("companies"),
    phone: v.string(),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin"]);

    const customers = await ctx.db
      .query("customers")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .filter((q) => q.eq(q.field("phone"), args.phone))
      .first();

    return customers;
  },
});
