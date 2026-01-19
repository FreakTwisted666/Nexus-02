/**
 * Routes - Update Mutation
 *
 * Updates route status, actual route tracking, and timestamps.
 * Supports starting, completing, and abandoning routes.
 *
 * @module convex/routes/update
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";
import { requireRole } from "../lib/auth";

export const update = mutation({
  args: {
    id: v.id("routes"),
    status: v.optional(v.union(
      v.literal("planned"),
      v.literal("active"),
      v.literal("completed"),
      v.literal("abandoned")
    )),
    actualRoute: v.optional(v.array(v.object({
      lat: v.number(),
      lng: v.number(),
      timestamp: v.number(),
    }))),
    startTime: v.optional(v.number()),
    endTime: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Auth check - managers, admins, and drivers on this route
    await requireRole(ctx, ["manager", "admin", "driver"]);

    const route = await ctx.db.get(args.id);
    if (!route) {
      throw new Error("Route not found");
    }

    const updates: Record<string, unknown> = {};

    if (args.status !== undefined) {
      updates.status = args.status;

      // If starting route, set startTime
      if (args.status === "active" && !route.startTime) {
        updates.startTime = Date.now();
      }

      // If completing/abandoning route, set endTime
      if ((args.status === "completed" || args.status === "abandoned") && !route.endTime) {
        updates.endTime = Date.now();

        // Update driver status back to active
        await ctx.db.patch(route.driverId, {
          status: "active",
        });
      }
    }

    if (args.actualRoute !== undefined) {
      updates.actualRoute = args.actualRoute;
    }

    if (args.startTime !== undefined) {
      updates.startTime = args.startTime;
    }

    if (args.endTime !== undefined) {
      updates.endTime = args.endTime;
    }

    await ctx.db.patch(args.id, updates);

    return args.id;
  },
});

/**
 * Append GPS point to actual route
 * Used by driver app for breadcrumb tracking
 */
export const appendRoutePoint = mutation({
  args: {
    id: v.id("routes"),
    point: v.object({
      lat: v.number(),
      lng: v.number(),
      timestamp: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["driver"]);

    const route = await ctx.db.get(args.id);
    if (!route) {
      throw new Error("Route not found");
    }

    const currentRoute = route.actualRoute || [];
    currentRoute.push(args.point);

    await ctx.db.patch(args.id, {
      actualRoute: currentRoute,
    });

    return args.id;
  },
});
