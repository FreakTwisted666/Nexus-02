/**
 * NEXUS Fleet Management Platform
 *
 * Mutation: Update Shipment Status
 *
 * Updates the delivery status of a shipment. This is a core mutation
 * used throughout the delivery lifecycle.
 */

import { v } from "convex/values";
import { mutation } from "../../_generated/server";
import { Doc, Id } from "../../_generated/dataModel";
import {
  requireRole,
  createAuditLog,
  requireCompanyShipment,
  AuthenticatedUser,
} from "../../lib/auth";

/**
 * Valid shipment status values
 */
const VALID_STATUSES = [
  "pending",
  "assigned",
  "in_transit",
  "delivered",
  "failed",
  "cancelled",
] as const;

type ShipmentStatus = typeof VALID_STATUSES[number];

/**
 * Valid status transitions
 */
const VALID_TRANSITIONS: Record<string, string[]> = {
  pending: ["assigned", "cancelled"],
  assigned: ["in_transit", "cancelled"],
  in_transit: ["delivered", "failed", "cancelled"],
  delivered: [], // Terminal state
  failed: ["in_transit", "cancelled"], // Can retry or cancel
  cancelled: [], // Terminal state
};

/**
 * Validates the requested status transition
 */
function validateTransition(currentStatus: string, newStatus: string) {
  if (!VALID_STATUSES.includes(newStatus as ShipmentStatus)) {
    throw new Error(
      `Invalid status '${newStatus}'. Must be one of: ${VALID_STATUSES.join(", ")}`
    );
  }

  const allowedTransitions = VALID_TRANSITIONS[currentStatus] || [];
  if (!allowedTransitions.includes(newStatus)) {
    throw new Error(
      `Invalid status transition: Cannot go from '${currentStatus}' to '${newStatus}'. Valid transitions: ${allowedTransitions.join(", ") || "none (terminal state)"}`
    );
  }
}

/**
 * Validates specific business rules for status changes
 */
function validateBusinessRules(
  newStatus: string,
  shipment: Doc<"shipments">,
  reason?: string
) {
  if (newStatus === "delivered" && !shipment.podId) {
    throw new Error(
      'Cannot mark as delivered: POD data required. Use submitPOD mutation instead.'
    );
  }

  if (newStatus === "failed" && !reason) {
    throw new Error(
      'Cannot mark as failed: Reason is required for failed deliveries.'
    );
  }
}

/**
 * Validates driver-specific permissions
 */
function validateDriverPermissions(
  user: AuthenticatedUser,
  shipment: Doc<"shipments">,
  newStatus: string
) {
  if (user.role !== "driver") return;

  // Driver ID check is handled in the main handler via requireCompanyShipment logic
  // or explicit check if types differ (User ID vs Driver ID)
  
  if (newStatus !== "in_transit" && newStatus !== "failed") {
    throw new Error(
      `Forbidden: Drivers can only update status to 'in_transit' or 'failed', not '${newStatus}'`
    );
  }
}

/**
 * Builds the update object for the patch operation
 */
function buildUpdates(
  newStatus: string,
  userId: string,
  reason?: string,
  metadata?: Record<string, unknown>
): Record<string, unknown> {
  const updates: Record<string, unknown> = {
    status: newStatus,
    updatedAt: Date.now(),
    updatedBy: userId,
  };

  if (newStatus === "in_transit") updates.pickedUpAt = Date.now();
  if (newStatus === "delivered") updates.deliveredAt = Date.now();
  
  if (newStatus === "failed" && reason) {
    updates.failureReason = reason;
    updates.failedAt = Date.now();
  }

  if (metadata) {
    updates.statusMetadata = metadata;
  }

  return updates;
}

/**
 * Update shipment status
 */
export default mutation({
  args: {
    shipmentId: v.id("shipments"),
    status: v.string(),
    reason: v.optional(v.string()),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    // 1. Get Shipment & User
    // Cast strictly because we know requireCompanyShipment returns the document
    // We really should fix requireCompanyShipment return type in the future to be generic
    const shipmentUntyped = await requireCompanyShipment(ctx, args.shipmentId);
    const shipment = shipmentUntyped as Doc<"shipments">;
    
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // 2. Validate
    // If status is missing (legacy data), default to pending
    const currentStatus = shipment.status || "pending";
    validateTransition(currentStatus, args.status);
    validateBusinessRules(args.status, shipment, args.reason);
    
    // Additional Driver Validation
    if (user.role === "driver") {
       const driverProfile = await ctx.runQuery("drivers:getByUserId", { userId: user.userId });
       // Assuming driverProfile returns a Doc<"drivers"> or null. 
       // In strict mode we'd define that too, but for now let's rely on string comparison
       // and safe casting.
       const driverRecord = driverProfile as { _id: Id<"drivers"> } | null;
       
       if (!driverRecord || String(shipment.driverId) !== String(driverRecord._id)) {
          throw new Error("Forbidden: You can only update your own shipments");
       }
       validateDriverPermissions(user, shipment, args.status);
    }

    // 3. Build & Apply Updates
    const updates = buildUpdates(args.status, user.userId, args.reason, args.metadata);
    await ctx.db.patch(args.shipmentId, updates);

    // 4. Audit Log
    await createAuditLog(
      ctx,
      user,
      "shipment.status_updated",
      "shipment",
      args.shipmentId.toString(),
      {
        before: { status: currentStatus },
        after: { status: args.status },
      },
      {
        trackingNumber: shipment.trackingNumber,
        reason: args.reason,
        metadata: args.metadata,
      }
    );

    // 5. Exception Handling
    if (args.status === "failed") {
      await ctx.runMutation("exceptions:create", {
        shipmentId: args.shipmentId,
        type: "delivery_failed",
        severity: "medium",
        description: args.reason || "Delivery failed",
        aiConfidence: 1.0,
        metadata: {
          statusChangeReason: args.reason,
          statusMetadata: args.metadata,
          reportedBy: user.userId,
          reportedByRole: user.role,
        },
      });
    }

    return await ctx.db.get(args.shipmentId);
  },
});
