/**
 * Routes - Create Mutation
 *
 * Creates a new route with shipment assignments and planned path.
 * Used when a manager assigns shipments to a driver.
 *
 * @module convex/routes/create
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";
import { requireRole } from "../lib/auth";

export const create = mutation({
  args: {
    companyId: v.id("companies"),
    driverId: v.id("drivers"),
    vehicleId: v.id("vehicles"),
    shipmentIds: v.array(v.id("shipments")),
    optimizedOrder: v.array(v.number()),
    plannedRoute: v.object({
      coordinates: v.array(v.object({ lat: v.number(), lng: v.number() })),
      distance: v.number(),
      estimatedDuration: v.number(),
      generatedByAI: v.boolean(),
    }),
  },
  handler: async (ctx, args) => {
    // Auth check - only managers and admins can create routes
    await requireRole(ctx, ["manager", "admin"]);

    // Validate driver belongs to company
    const driver = await ctx.db.get(args.driverId);
    if (!driver || driver.companyId !== args.companyId) {
      throw new Error("Driver not found or does not belong to company");
    }

    // Validate vehicle belongs to company
    const vehicle = await ctx.db.get(args.vehicleId);
    if (!vehicle || vehicle.companyId !== args.companyId) {
      throw new Error("Vehicle not found or does not belong to company");
    }

    // Validate all shipments belong to company
    for (const shipmentId of args.shipmentIds) {
      const shipment = await ctx.db.get(shipmentId);
      if (!shipment || shipment.companyId !== args.companyId) {
        throw new Error(`Shipment ${shipmentId} not found or does not belong to company`);
      }
    }

    // Create the route
    const routeId = await ctx.db.insert("routes", {
      companyId: args.companyId,
      driverId: args.driverId,
      vehicleId: args.vehicleId,
      status: "planned",
      shipmentIds: args.shipmentIds,
      optimizedOrder: args.optimizedOrder,
      plannedRoute: args.plannedRoute,
      actualRoute: undefined,
      startTime: undefined,
      endTime: undefined,
    });

    // Update shipments to assigned status
    for (const shipmentId of args.shipmentIds) {
      await ctx.db.patch(shipmentId, {
        driverId: args.driverId,
        status: "assigned",
        updatedAt: Date.now(),
      });
    }

    // Update driver status
    await ctx.db.patch(args.driverId, {
      status: "on_route",
    });

    return routeId;
  },
});
