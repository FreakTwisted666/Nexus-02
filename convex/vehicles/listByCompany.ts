/**
 * Vehicles - List by Company Query
 *
 * Retrieves vehicles for a company with status filtering.
 *
 * @module convex/vehicles/listByCompany
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * List all vehicles for a company with optional status filter
 */
export const listByCompany = query({
  args: {
    companyId: v.id("companies"),
    status: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin"]);

    let vehicles;

    if (args.status) {
      vehicles = await ctx.db
        .query("vehicles")
        .withIndex("by_status", (q) => 
          q.eq("companyId", args.companyId).eq("status", args.status)
        )
        .take(args.limit || 100);
    } else {
      vehicles = await ctx.db
        .query("vehicles")
        .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
        .take(args.limit || 100);
    }

    return vehicles;
  },
});

/**
 * Get vehicle count by status for dashboard
 */
export const getStats = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin"]);

    const vehicles = await ctx.db
      .query("vehicles")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .collect();

    return {
      total: vehicles.length,
      active: vehicles.filter((v) => v.status === "active").length,
      maintenance: vehicles.filter((v) => v.status === "maintenance").length,
      idle: vehicles.filter((v) => v.status === "idle").length,
      decommissioned: vehicles.filter((v) => v.status === "decommissioned").length,
    };
  },
});

/**
 * Get available vehicles (active and unassigned)
 */
export const listAvailable = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin"]);

    // Get all active vehicles
    const vehicles = await ctx.db
      .query("vehicles")
      .withIndex("by_status", (q) => 
        q.eq("companyId", args.companyId).eq("status", "active")
      )
      .collect();

    // Get all drivers with assigned vehicles
    const drivers = await ctx.db
      .query("drivers")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .collect();

    const assignedVehicleIds = new Set(
      drivers.flatMap((d) => (d.assignedVehicleId ? [d.assignedVehicleId.toString()] : []))
    );

    // Filter to unassigned vehicles
    return vehicles.filter(
      (v) => !assignedVehicleIds.has(v._id.toString())
    );
  },
});
