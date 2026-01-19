/**
 * NEXUS Fleet Management Platform
 *
 * Mutation: Update Exception Status
 *
 * Updates the status of an exception (open, investigating, resolved, dismissed)
 * and optionally adds resolution notes.
 *
 * Auth: Managers and Admins only
 * Scoping: Can only update exceptions from the user's company
 */

import { v } from "convex-values";

import { mutation } from "../../_generated/server";
import { requireRole, createAuditLog } from "../../lib/auth";

/**
 * Update exception status
 *
 * @param ctx - Convex mutation context
 * @param args.exceptionId - Exception ID to update
 * @param args.status - New status (open, investigating, resolved, dismissed)
 * @param args.resolutionNotes - Optional notes when resolving/dismissing
 * @returns The updated exception ID
 *
 * @example
 * ```typescript
 * await ctx.runMutation("exceptions:mutations:updateStatus", {
 *   exceptionId: "exception_123",
 *   status: "resolved",
 *   resolutionNotes: "Contacted driver, verified legitimate GPS issue"
 * });
 * ```
 */
export default mutation({
  args: {
    exceptionId: v.id("exceptions"),
    status: v.string(),
    resolutionNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Auth: Require manager or admin
    const user = await requireRole(ctx, ["manager", "admin"]);

    // Validate status
    const validStatuses = ["open", "investigating", "resolved", "dismissed"];
    if (!validStatuses.includes(args.status)) {
      throw new Error(
        `Invalid status '${args.status}'. Must be one of: ${validStatuses.join(", ")}`
      );
    }

    // Fetch exception
    const exception = await ctx.db.get(args.exceptionId);
    if (!exception) {
      throw new Error("Exception not found");
    }

    // Verify company access
    if (exception.companyId !== user.companyId) {
      throw new Error("Forbidden: Exception does not belong to your company");
    }

    // Update resolved flag and timestamp
    const resolved = args.status === "resolved" || args.status === "dismissed";
    const resolvedAt = resolved ? Date.now() : undefined;
    const resolvedBy = resolved ? user.userId : undefined;

    // Update exception
    await ctx.db.patch(args.exceptionId, {
      status: args.status,
      resolved,
      resolvedAt,
      resolvedBy,
      resolution: args.resolutionNotes,
    });

    // Create audit log
    await createAuditLog(
      ctx,
      user,
      "exception.status_updated",
      "exception",
      args.exceptionId.toString(),
      {
        before: {
          status: exception.status,
          resolved: exception.resolved,
        },
        after: {
          status: args.status,
          resolved,
          resolutionNotes: args.resolutionNotes,
        },
      }
    );

    return args.exceptionId;
  },
});
