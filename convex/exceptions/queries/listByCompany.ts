/**
 * NEXUS Fleet Management Platform
 *
 * Query: List Exceptions by Company
 *
 * Retrieves all exceptions for a company with optional filtering by
 * severity, status, and type. Results are sorted by severity (critical first)
 * and then by creation time (newest first).
 *
 * Auth: Managers and Admins only
 * Scoping: Returns only exceptions for the user's company
 */

import { v } from "convex-values";

import { query } from "../../_generated/server";
import { requireRole } from "../../lib/auth";

/**
 * List exceptions for the company with optional filters
 *
 * @param ctx - Convex query context
 * @param args.severity - Optional severity filter (low, medium, high, critical)
 * @param args.status - Optional status filter (open, investigating, resolved, dismissed)
 * @param args.type - Optional exception type filter
 * @param args.limit - Maximum number of results (default: 50)
 * @returns Array of exception records sorted by severity and time
 *
 * @example
 * ```typescript
 * // Get all unresolved critical exceptions
 * const criticalExceptions = await ctx.runQuery("exceptions:queries:listByCompany", {
 *   severity: "critical",
 *   status: "open"
 * });
 * ```
 */
export default query({
  args: {
    severity: v.optional(v.string()),
    status: v.optional(v.string()),
    type: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Auth: Require manager or admin
    const user = await requireRole(ctx, ["manager", "admin"]);

    // Build base query with company filter
    let exceptions = await ctx.db
      .query("exceptions")
      .withIndex("by_company_resolved", (q) =>
        q.eq("companyId", user.companyId).eq("resolved", false)
      )
      .collect();

    // Apply filters
    if (args.severity) {
      exceptions = exceptions.filter((e) => e.severity === args.severity);
    }

    if (args.status) {
      exceptions = exceptions.filter((e) => e.status === args.status);
    }

    if (args.type) {
      exceptions = exceptions.filter((e) => e.type === args.type);
    }

    // Sort by severity (critical first) and then by creation time (newest first)
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    exceptions.sort((a, b) => {
      const severityA = severityOrder[a.severity as keyof typeof severityOrder] ?? 999;
      const severityB = severityOrder[b.severity as keyof typeof severityOrder] ?? 999;
      if (severityA !== severityB) {
        return severityA - severityB;
      }
      return b.createdAt - a.createdAt;
    });

    // Apply limit
    const limit = args.limit ?? 50;
    return exceptions.slice(0, limit);
  },
});
