/**
 * Audit Logs - List by Company Query
 *
 * Retrieves paginated audit logs with filtering.
 *
 * @module convex/audit_logs/listByCompany
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireRole } from "../lib/auth";

/**
 * List audit logs for a company with pagination and filters
 */
export const listByCompany = query({
  args: {
    companyId: v.id("companies"),
    limit: v.optional(v.number()),
    userId: v.optional(v.string()),
    action: v.optional(v.string()),
    entityType: v.optional(v.string()),
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Only admins can view audit logs
    await requireRole(ctx, ["admin"]);

    let logs = await ctx.db
      .query("audit_logs")
      .withIndex("by_company_time", (q) => q.eq("companyId", args.companyId))
      .order("desc")
      .take(args.limit || 100);

    // Apply filters
    if (args.userId) {
      logs = logs.filter((log) => log.userId === args.userId);
    }

    if (args.action) {
      logs = logs.filter((log) => log.action.includes(args.action!));
    }

    if (args.entityType) {
      logs = logs.filter((log) => log.entityType === args.entityType);
    }

    if (args.startDate) {
      logs = logs.filter((log) => log.timestamp >= args.startDate!);
    }

    if (args.endDate) {
      logs = logs.filter((log) => log.timestamp <= args.endDate!);
    }

    return logs;
  },
});

/**
 * Get audit log count for dashboard
 */
export const getCount = query({
  args: {
    companyId: v.id("companies"),
    since: v.optional(v.number()), // Timestamp
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);

    let logs = await ctx.db
      .query("audit_logs")
      .withIndex("by_company_time", (q) => q.eq("companyId", args.companyId))
      .collect();

    if (args.since) {
      logs = logs.filter((log) => log.timestamp >= args.since!);
    }

    return logs.length;
  },
});

/**
 * Get audit logs by user
 */
export const listByUser = query({
  args: {
    userId: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);

    const logs = await ctx.db
      .query("audit_logs")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(args.limit || 50);

    return logs;
  },
});
