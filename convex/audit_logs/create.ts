import { v } from "convex/values";

import { mutation } from "../_generated/server";

/**
 * Creates an audit log entry
 *
 * Audit logs track all significant state changes for compliance
 * and debugging purposes.
 */
export default mutation({
  args: {
    companyId: v.id("companies"),
    userId: v.string(),
    userRole: v.string(),
    action: v.string(),
    entityType: v.string(),
    entityId: v.string(),
    changes: v.optional(
      v.object({
        before: v.any(),
        after: v.any(),
      })
    ),
    metadata: v.any(),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    timestamp: v.number(),
  },
  handler: async (ctx, args) => {
    const auditLogId = await ctx.db.insert("audit_logs", {
      companyId: args.companyId,
      userId: args.userId,
      userRole: args.userRole,
      action: args.action,
      entityType: args.entityType,
      entityId: args.entityId,
      changes: args.changes,
      metadata: args.metadata,
      ipAddress: args.ipAddress,
      userAgent: args.userAgent,
      timestamp: args.timestamp,
    });

    return auditLogId;
  },
});
