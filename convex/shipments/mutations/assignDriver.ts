/**
 * NEXUS Fleet Management Platform
 *
 * Mutation: Assign Driver to Shipment
 *
 * Assigns or reassigns a driver to a shipment. This changes the shipment
 * status from "pending" to "assigned" and is used by:
 * - Manager App: Manual driver assignment
 * - AI Auto-Dispatch: Automated driver recommendations
 * - Route Optimization: Batch assignments
 *
 * Validation:
 * - Driver must belong to the same company
 * - Driver must be in "active" status
 * - Shipment must be in "pending" status
 * - Cannot reassign if already "in_transit"
 *
 * Auth: Requires manager or admin role
 * Scoping: Can only assign drivers within user's company
 *
 * Side Effects:
 * - Creates audit log entry
 * - Updates shipment status to "assigned"
 * - Records assignment timestamp
 */

import { v } from "convex/values";

import { mutation } from "../../_generated/server";
import { requireManager, createAuditLog, requireCompanyShipment } from "../../lib/auth";

/**
 * Assign a driver to a shipment
 *
 * @param ctx - Convex mutation context
 * @param args.shipmentId - Shipment to assign driver to
 * @param args.driverId - Driver to assign
 * @param args.assignedBy - User making the assignment (defaults to authenticated user)
 * @param args.assignmentReason - Optional reason for assignment (useful for AI recommendations)
 * @returns The updated shipment object
 *
 * @example
 * ```typescript
 * // Manual assignment
 * const assigned = await ctx.runMutation("shipments:mutations:assignDriver", {
 *   shipmentId: "shipment_123",
 *   driverId: "driver_456"
 * });
 *
 * // AI-recommended assignment
 * const aiAssigned = await ctx.runMutation("shipments:mutations:assignDriver", {
 *   shipmentId: "shipment_123",
 *   driverId: "driver_456",
 *   assignmentReason: "AI auto-dispatch: Optimal route match (confidence: 0.92)"
 * });
 * ```
 */
export default mutation({
  args: {
    shipmentId: v.id("shipments"),
    driverId: v.id("drivers"),
    assignedBy: v.optional(v.string()),
    assignmentReason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Enforce RBAC: Only managers/admins can assign drivers
    const user = await requireManager(ctx);

    // Get the shipment (validates company access)
    const shipment = await requireCompanyShipment(ctx, args.shipmentId);

    // Validation: Shipment must be in "pending" status
    if (shipment.status !== "pending") {
      throw new Error(
        `Cannot assign driver to shipment with status '${shipment.status}': Only pending shipments can be assigned`
      );
    }

    // Validation: Cannot reassign if already has a driver
    if (shipment.driverId) {
      throw new Error(
        `Shipment already assigned to driver ${shipment.driverId}. Use reassign operation instead.`
      );
    }

    // Get the driver to validate
    const driver = await ctx.db.get(args.driverId);

    if (!driver) {
      throw new Error("Driver not found");
    }

    // Validation: Driver must belong to the same company
    if (driver.companyId !== user.companyId) {
      throw new Error(
        "Forbidden: Driver does not belong to your company"
      );
    }

    // Validation: Driver must be in "active" status
    if (driver.status !== "active") {
      throw new Error(
        `Cannot assign driver with status '${driver.status}': Only active drivers can be assigned shipments`
      );
    }

    // Perform the assignment
    await ctx.db.patch(args.shipmentId, {
      driverId: args.driverId,
      status: "assigned",
      assignedAt: Date.now(),
      assignedBy: args.assignedBy || user.userId,
      updatedAt: Date.now(),
      updatedBy: user.userId,
    });

    // Create audit log
    await createAuditLog(
      ctx,
      user,
      "shipment.assigned",
      "shipment",
      args.shipmentId.toString(),
      {
        before: {
          driverId: shipment.driverId,
          status: shipment.status,
        },
        after: {
          driverId: args.driverId,
          status: "assigned",
        },
      },
      {
        trackingNumber: shipment.trackingNumber,
        driverName: driver.name,
        assignmentReason: args.assignmentReason || "Manual assignment",
      }
    );

    // Return updated shipment
    return await ctx.db.get(args.shipmentId);
  },
});
