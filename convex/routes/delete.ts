/**
 * Routes - Delete Mutation
 *
 * Soft deletes a route by setting status to abandoned.
 * Releases driver and unassigns shipments.
 *
 * @module convex/routes/delete
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";
import { requireRole } from "../lib/auth";

export const deleteRoute = mutation({
  args: {
    id: v.id("routes"),
  },
  handler: async (ctx, args) => {
    // Auth check - only managers and admins can delete routes
    await requireRole(ctx, ["manager", "admin"]);

    const route = await ctx.db.get(args.id);
    if (!route) {
      throw new Error("Route not found");
    }

    // Mark route as abandoned
    await ctx.db.patch(args.id, {
      status: "abandoned",
      endTime: Date.now(),
    });

    // Release driver back to active
    await ctx.db.patch(route.driverId, {
      status: "active",
    });

    // Unassign all shipments
    for (const shipmentId of route.shipmentIds) {
      const shipment = await ctx.db.get(shipmentId);
      if (shipment && shipment.status === "assigned") {
        await ctx.db.patch(shipmentId, {
          driverId: undefined,
          status: "pending",
          updatedAt: Date.now(),
        });
      }
    }

    return args.id;
  },
});

/**
 * Hard delete route - only for cleaning up test data
 * Should not be used in production
 */
export const hardDelete = mutation({
  args: {
    id: v.id("routes"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);

    const route = await ctx.db.get(args.id);
    if (!route) {
      throw new Error("Route not found");
    }

    await ctx.db.delete(args.id);

    return args.id;
  },
});
