/**
 * Customers - Delete Mutation
 *
 * Deletes a customer. Will fail if customer has active shipments.
 *
 * @module convex/customers/delete
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";
import { requireRole } from "../lib/auth";

export const deleteCustomer = mutation({
  args: {
    id: v.id("customers"),
  },
  handler: async (ctx, args) => {
    // Auth check - only managers and admins can delete customers
    await requireRole(ctx, ["manager", "admin"]);

    const customer = await ctx.db.get(args.id);
    if (!customer) {
      throw new Error("Customer not found");
    }

    // Check for active shipments
    const activeShipments = await ctx.db
      .query("shipments")
      .filter((q) => 
        q.and(
          q.eq(q.field("customerId"), args.id),
          q.neq(q.field("status"), "delivered"),
          q.neq(q.field("status"), "cancelled"),
          q.neq(q.field("status"), "failed")
        )
      )
      .first();

    if (activeShipments) {
      throw new Error("Cannot delete customer with active shipments");
    }

    await ctx.db.delete(args.id);

    return args.id;
  },
});

/**
 * Archive customer instead of deleting
 * Not implemented in schema - would need to add 'archived' field
 */
// export const archive = mutation({ ... });
