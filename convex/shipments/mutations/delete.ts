/**
 * NEXUS Fleet Management Platform
 *
 * Mutation: Delete (Soft Delete) Shipment
 *
 * Performs a soft delete on a shipment by marking it as "deleted"
 * instead of removing it from the database. This preserves:
 * - Audit trail and delivery history
 * - Analytics and reporting data
 * - Ability to restore if needed
 *
 * Validation:
 * - Cannot delete shipments that are "in_transit" or "delivered"
 * - Can only delete "pending" or "assigned" shipments
 * - Requires confirmation for shipments with assigned drivers
 *
 * Auth: Requires manager or admin role
 * Scoping: Can only delete shipments in user's company
 *
 * Side Effects:
 * - Creates audit log entry
 * - Updates status to "cancelled" with deletion reason
 * - Preserves all data for record-keeping
 */

import { v } from "convex/values";

import { mutation } from "../../_generated/server";
import { requireManager, createAuditLog, requireCompanyShipment } from "../../lib/auth";

/**
 * Soft delete a shipment (mark as cancelled)
 *
 * @param ctx - Convex mutation context
 * @param args.id - Shipment ID to delete
 * @param args.reason - Reason for deletion (required)
 * @param args.confirmDriverAssignment - Confirmation flag if shipment has assigned driver
 * @returns The cancelled shipment object
 *
 * @example
 * ```typescript
 * // Cancel pending shipment
 * const cancelled = await ctx.runMutation("shipments:mutations:delete", {
 *   id: "shipment_123",
 *   reason: "Customer cancelled order"
 * });
 *
 * // Cancel assigned shipment (requires confirmation)
 * const reassigned = await ctx.runMutation("shipments:mutations:delete", {
 *   id: "shipment_456",
 *   reason: "Order cancelled - driver will be reassigned",
 *   confirmDriverAssignment: true
 * });
 * ```
 */
export default mutation({
  args: {
    id: v.id("shipments"),
    reason: v.string(),
    confirmDriverAssignment: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    // Enforce RBAC: Only managers/admins can delete shipments
    const user = await requireManager(ctx);

    // Get the shipment (validates company access)
    const shipment = await requireCompanyShipment(ctx, args.id);

    // Validation: Cannot delete if already in terminal state
    if (["delivered", "cancelled"].includes(shipment.status)) {
      throw new Error(
        `Cannot delete shipment with status '${shipment.status}': Shipment is already ${shipment.status}`
      );
    }

    // Validation: Cannot delete if in transit
    if (shipment.status === "in_transit") {
      throw new Error(
        "Cannot delete shipment that is in transit: Shipment must be delivered or failed first"
      );
    }

    // Validation: Require confirmation if shipment has assigned driver
    if (shipment.driverId && !args.confirmDriverAssignment) {
      const driver = await ctx.db.get(shipment.driverId);
      throw new Error(
        `Shipment is assigned to driver ${driver?.name || shipment.driverId}. ` +
          "To cancel this shipment, set confirmDriverAssignment: true to acknowledge the driver will need to be reassigned."
      );
    }

    // Validation: Reason is required
    if (!args.reason || args.reason.trim().length === 0) {
      throw new Error("Deletion reason is required: Please provide a reason for cancelling this shipment");
    }

    // Get driver info for audit log if assigned
    let driverName;
    if (shipment.driverId) {
      const driver = await ctx.db.get(shipment.driverId);
      driverName = driver?.name;
    }

    // Perform soft delete by updating status to "cancelled"
    await ctx.db.patch(args.id, {
      status: "cancelled",
      cancellationReason: args.reason,
      cancelledAt: Date.now(),
      cancelledBy: user.userId,
      updatedAt: Date.now(),
      updatedBy: user.userId,
    });

    // Create audit log
    await createAuditLog(
      ctx,
      user,
      "shipment.cancelled",
      "shipment",
      args.id.toString(),
      {
        before: {
          status: shipment.status,
          driverId: shipment.driverId,
        },
        after: {
          status: "cancelled",
          cancellationReason: args.reason,
        },
      },
      {
        trackingNumber: shipment.trackingNumber,
        cancellationReason: args.reason,
        hadDriverAssigned: !!shipment.driverId,
        driverName,
      }
    );

    // Return updated shipment
    return await ctx.db.get(args.id);
  },
});
