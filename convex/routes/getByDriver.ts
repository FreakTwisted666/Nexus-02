/**
 * Routes - Query by Driver
 *
 * Retrieves routes assigned to a specific driver.
 * Supports filtering by status.
 *
 * @module convex/routes/getByDriver
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * Get the active route for a driver
 */
export const getActiveRoute = query({
  args: {
    driverId: v.id("drivers"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin", "driver"]);

    const routes = await ctx.db
      .query("routes")
      .withIndex("by_driver", (q) => 
        q.eq("driverId", args.driverId).eq("status", "active")
      )
      .first();

    return routes;
  },
});

/**
 * Get all routes for a driver with optional status filter
 */
export const listByDriver = query({
  args: {
    driverId: v.id("drivers"),
    status: v.optional(v.union(
      v.literal("planned"),
      v.literal("active"),
      v.literal("completed"),
      v.literal("abandoned")
    )),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin", "driver"]);

    let query = ctx.db.query("routes");

    if (args.status) {
      query = query.withIndex("by_driver", (q) => 
        q.eq("driverId", args.driverId).eq("status", args.status)
      );
    } else {
      // Get all routes for driver, filter by driverId only
      const allRoutes = await ctx.db
        .query("routes")
        .filter((q) => q.eq(q.field("driverId"), args.driverId))
        .order("desc")
        .take(args.limit || 50);
      
      return allRoutes;
    }

    const routes = await query
      .order("desc")
      .take(args.limit || 50);

    return routes;
  },
});

/**
 * Get route with expanded shipment details
 */
export const getWithShipments = query({
  args: {
    id: v.id("routes"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin", "driver"]);

    const route = await ctx.db.get(args.id);
    if (!route) {
      return null;
    }

    // Expand shipments
    const shipments = await Promise.all(
      route.shipmentIds.map((id) => ctx.db.get(id))
    );

    // Get driver info
    const driver = await ctx.db.get(route.driverId);

    // Get vehicle info
    const vehicle = await ctx.db.get(route.vehicleId);

    return {
      ...route,
      shipments: shipments.filter(Boolean),
      driver,
      vehicle,
    };
  },
});
