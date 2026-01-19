/**
 * Customers - List by Company Query
 *
 * Retrieves paginated customer list for a company.
 *
 * @module convex/customers/listByCompany
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * List all customers for a company with pagination
 */
export const listByCompany = query({
  args: {
    companyId: v.id("companies"),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin"]);

    let customers = await ctx.db
      .query("customers")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .order("asc")
      .take(args.limit || 100);

    // Filter by search term if provided
    if (args.search) {
      const searchLower = args.search.toLowerCase();
      customers = customers.filter(
        (c) =>
          c.name.toLowerCase().includes(searchLower) ||
          c.phone.includes(args.search) ||
          c.defaultAddress.street.toLowerCase().includes(searchLower) ||
          c.defaultAddress.city.toLowerCase().includes(searchLower)
      );
    }

    return customers;
  },
});

/**
 * Get customer count for a company
 */
export const getCount = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin"]);

    const customers = await ctx.db
      .query("customers")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .collect();

    return customers.length;
  },
});
