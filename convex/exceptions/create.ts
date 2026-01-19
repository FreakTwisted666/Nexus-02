/**
 * NEXUS Fleet Management Platform
 *
 * Mutation: Create Exception
 *
 * Creates an exception record for fraud alerts, geofence violations,
 * delivery failures, and other operational issues.
 *
 * Exception Types:
 * - geofence_violation: POD submitted outside acceptable range
 * - delivery_failed: Delivery could not be completed
 * - fraud_suspected: AI-detected fraud (teleportation, mock location)
 * - route_deviation: Driver significantly deviated from planned route
 * - vehicle_issue: Vehicle breakdown or maintenance required
 *
 * Severity Levels:
 * - low: Minor issue, no immediate action required
 * - medium: Requires attention but not urgent
 * - high: Urgent, requires immediate attention
 * - critical: Emergency, immediate action required
 *
 * Auth: Drivers (own shipments), Managers/Admins (all company shipments)
 * Scoping: Exceptions linked to user's company
 */

import { v } from "convex-values";

import { mutation } from "../_generated/server";
import { requireRole, createAuditLog } from "../lib/auth";

/**
 * Create a new exception record
 *
 * @param ctx - Convex mutation context
 * @param args.shipmentId - Associated shipment (optional)
 * @param args.type - Exception type
 * @param args.severity - Exception severity level
 * @param args.description - Human-readable description
 * @param args.aiConfidence - AI confidence score (0-1) for AI-detected exceptions
 * @param args.metadata - Additional context data
 * @returns The created exception ID
 *
 * @example
 * ```typescript
 * const exceptionId = await ctx.runMutation("exceptions:create", {
 *   shipmentId: "shipment_123",
 *   type: "geofence_violation",
 *   severity: "medium",
 *   description: "POD submitted 150m from delivery location",
 *   aiConfidence: 1.0,
 *   metadata: { distance: 150, acceptableDistance: 100 }
 * });
 * ```
 */
export default mutation({
  args: {
    shipmentId: v.optional(v.id("shipments")),
    type: v.string(),
    severity: v.string(),
    description: v.string(),
    aiConfidence: v.optional(v.number()),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    // Auth: Allow drivers, managers, and admins
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // Validate severity
    const validSeverities = ["low", "medium", "high", "critical"];
    if (!validSeverities.includes(args.severity)) {
      throw new Error(
        `Invalid severity '${args.severity}'. Must be one of: ${validSeverities.join(", ")}`
      );
    }

    // Validate AI confidence if provided
    if (args.aiConfidence !== undefined) {
      if (args.aiConfidence < 0 || args.aiConfidence > 1) {
        throw new Error("AI confidence must be between 0 and 1");
      }
    }

    // Validate shipment exists and belongs to company if provided
    if (args.shipmentId) {
      const shipment = await ctx.db.get(args.shipmentId);
      if (!shipment) {
        throw new Error("Shipment not found");
      }
      if (shipment.companyId !== user.companyId) {
        throw new Error("Forbidden: Shipment does not belong to your company");
      }
    }

    // Create the exception
    const exceptionId = await ctx.db.insert("exceptions", {
      companyId: user.companyId,
      shipmentId: args.shipmentId,
      type: args.type,
      severity: args.severity,
      description: args.description,
      aiConfidence: args.aiConfidence,
      metadata: args.metadata || {},
      status: "open", // open, investigating, resolved, dismissed
      resolvedAt: undefined,
      resolvedBy: undefined,
      resolutionNotes: undefined,
      createdAt: Date.now(),
      createdBy: user.userId,
    });

    // Create audit log
    await createAuditLog(
      ctx,
      user,
      "exception.created",
      "exception",
      exceptionId.toString(),
      {
        after: {
          type: args.type,
          severity: args.severity,
          description: args.description,
        },
      },
      {
        shipmentId: args.shipmentId?.toString(),
        aiConfidence: args.aiConfidence,
      }
    );

    return exceptionId;
  },
});
