/**
 * Vehicles - Create Maintenance Reminder Mutation
 *
 * Convenience wrapper around the maintenance reminders table for vehicle-related UIs.
 * This is used by the Driver app after completing the pre-trip checklist.
 *
 * @module convex/vehicles/createMaintenanceReminder
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";

/**
 * Creates a maintenance reminder entry (typically a routine inspection record).
 */
export default mutation({
  args: {
    vehicleId: v.id("vehicles"),
    companyId: v.string(),
    urgency: v.string(),
    predictedIssues: v.array(v.string()),
    recommendations: v.array(v.string()),
    nextServiceDate: v.number(),
    createdAt: v.number(),
  },
  handler: async (ctx, args) => {
    const reminderId = await ctx.db.insert("maintenance_reminders", {
      vehicleId: args.vehicleId,
      companyId: args.companyId,
      urgency: args.urgency,
      predictedIssues: args.predictedIssues,
      recommendations: args.recommendations,
      nextServiceDate: args.nextServiceDate,
      status: "pending",
      createdAt: args.createdAt,
    });

    return reminderId;
  },
});

