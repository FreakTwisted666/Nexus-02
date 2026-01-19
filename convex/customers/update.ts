/**
 * Customers - Update Mutation
 *
 * Updates customer information.
 *
 * @module convex/customers/update
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";
import { requireRole } from "../lib/auth";

export const update = mutation({
  args: {
    id: v.id("customers"),
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    defaultAddress: v.optional(v.object({
      street: v.string(),
      city: v.string(),
      coordinates: v.object({
        lat: v.number(),
        lng: v.number(),
      }),
    })),
  },
  handler: async (ctx, args) => {
    // Auth check - only managers and admins can update customers
    await requireRole(ctx, ["manager", "admin"]);

    const customer = await ctx.db.get(args.id);
    if (!customer) {
      throw new Error("Customer not found");
    }

    // If updating phone, check for duplicates
    if (args.phone && args.phone !== customer.phone) {
      const existingCustomer = await ctx.db
        .query("customers")
        .withIndex("by_company", (q) => q.eq("companyId", customer.companyId))
        .filter((q) => q.eq(q.field("phone"), args.phone))
        .first();

      if (existingCustomer) {
        throw new Error("Customer with this phone number already exists");
      }
    }

    // Build updates object
    const updates: Record<string, unknown> = {};
    if (args.name !== undefined) {updates.name = args.name;}
    if (args.phone !== undefined) {updates.phone = args.phone;}
    if (args.defaultAddress !== undefined) {updates.defaultAddress = args.defaultAddress;}

    await ctx.db.patch(args.id, updates);

    return args.id;
  },
});
