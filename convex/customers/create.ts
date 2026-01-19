/**
 * Customers - Create Mutation
 *
 * Creates a new customer record.
 *
 * @module convex/customers/create
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";
import { requireRole } from "../lib/auth";

export const create = mutation({
  args: {
    companyId: v.id("companies"),
    name: v.string(),
    phone: v.string(),
    defaultAddress: v.object({
      street: v.string(),
      city: v.string(),
      coordinates: v.object({
        lat: v.number(),
        lng: v.number(),
      }),
    }),
  },
  handler: async (ctx, args) => {
    // Auth check - only managers and admins can create customers
    await requireRole(ctx, ["manager", "admin"]);

    // Validate company exists
    const company = await ctx.db.get(args.companyId);
    if (!company) {
      throw new Error("Company not found");
    }

    // Check for duplicate phone within company
    const existingCustomer = await ctx.db
      .query("customers")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .filter((q) => q.eq(q.field("phone"), args.phone))
      .first();

    if (existingCustomer) {
      throw new Error("Customer with this phone number already exists");
    }

    // Create the customer
    const customerId = await ctx.db.insert("customers", {
      companyId: args.companyId,
      name: args.name,
      phone: args.phone,
      defaultAddress: args.defaultAddress,
    });

    return customerId;
  },
});
