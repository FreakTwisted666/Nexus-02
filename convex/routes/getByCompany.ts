/**
 * Routes - Query by Company
 *
 * Retrieves all routes for a company with filtering and pagination.
 * Used by the Manager app for route oversight.
 *
 * @module convex/routes/getByCompany
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * List all routes for a company with optional status filter
 */
export const listByCompany = query({
  args: {
    companyId: v.id("companies"),
    status: v.optional(v.union(
      v.literal("planned"),
      v.literal("active"),
      v.literal("completed"),
      v.literal("abandoned")
    )),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin"]);

    let routes;

    if (args.status) {
      // Filter by company and status
      routes = await ctx.db
        .query("routes")
        .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
        .filter((q) => q.eq(q.field("status"), args.status))
        .order("desc")
        .take(args.limit || 100);
    } else {
      // All routes for company
      routes = await ctx.db
        .query("routes")
        .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
        .order("desc")
        .take(args.limit || 100);
    }

    return routes;
  },
});

/**
 * Get all active routes for a company (for live map)
 */
export const listActive = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin"]);

    const routes = await ctx.db
      .query("routes")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();

    // Expand with driver info for map display
    const routesWithDrivers = await Promise.all(
      routes.map(async (route) => {
        const driver = await ctx.db.get(route.driverId);
        return {
          ...route,
          driver,
        };
      })
    );

    return routesWithDrivers;
  },
});

/**
 * Get route statistics for dashboard
 */
export const getStats = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["manager", "admin"]);

    const allRoutes = await ctx.db
      .query("routes")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .collect();

    const stats = {
      total: allRoutes.length,
      planned: allRoutes.filter((r) => r.status === "planned").length,
      active: allRoutes.filter((r) => r.status === "active").length,
      completed: allRoutes.filter((r) => r.status === "completed").length,
      abandoned: allRoutes.filter((r) => r.status === "abandoned").length,
    };

    // Calculate today's stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStart = today.getTime();

    const todayRoutes = allRoutes.filter(
      (r) => r.startTime && r.startTime >= todayStart
    );

    return {
      ...stats,
      todayActive: todayRoutes.filter((r) => r.status === "active").length,
      todayCompleted: todayRoutes.filter((r) => r.status === "completed").length,
    };
  },
});
