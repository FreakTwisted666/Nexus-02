/**
 * NEXUS Fleet Management Platform
 *
 * Mutation: Update Shipment
 *
 * Updates an existing shipment's details. Only certain fields can be
 * modified after creation to maintain data integrity.
 *
 * Updatable fields:
 * - Customer contact info
 * - Time windows (if not yet in transit)
 * - Package details (if not yet picked up)
 * - Priority
 * - Special instructions
 * - Notes
 *
 * Protected fields (cannot be updated):
 * - Tracking number
 * - Coordinates (requires delete + recreate)
 * - Status (use updateStatus mutation)
 * - Driver assignment (use assignDriver mutation)
 * - POD data (use submitPOD mutation)
 *
 * Auth: Requires manager or admin role
 * Scoping: Can only update shipments in user's company
 *
 * Side Effects:
 * - Creates audit log with before/after state
 */

import { v } from "convex/values";

import { mutation } from "../../_generated/server";
import { requireManager, createAuditLog, requireCompanyShipment } from "../../lib/auth";

/**
 * Update an existing shipment
 *
 * @param ctx - Convex mutation context
 * @param args.id - Shipment ID to update
 * @param args.updates - Fields to update
 * @returns The updated shipment object
 *
 * @example
 * ```typescript
 * const updated = await ctx.runMutation("shipments:mutations:update", {
 *   id: "shipment_123",
 *   updates: {
 *     customerPhone: "+639987654321",
 *     priority: "high",
 *     specialInstructions: "Please call customer upon arrival"
 *   }
 * });
 * ```
 */
export default mutation({
  args: {
    id: v.id("shipments"),
    updates: v.object({
      customerName: v.optional(v.string()),
      customerPhone: v.optional(v.string()),
      pickupTimeWindow: v.optional(
        v.object({
          start: v.number(),
          end: v.number(),
        })
      ),
      deliveryTimeWindow: v.optional(
        v.object({
          start: v.number(),
          end: v.number(),
        })
      ),
      packageDetails: v.optional(
        v.object({
          weight: v.number(),
          dimensions: v.object({
            length: v.number(),
            width: v.number(),
            height: v.number(),
          }),
          description: v.string(),
          category: v.optional(v.string()),
          value: v.optional(v.number()),
          requiresSignature: v.boolean(),
          isFragile: v.optional(v.boolean()),
        })
      ),
      priority: v.optional(
        v.string()
      ),
      specialInstructions: v.optional(v.string()),
      notes: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    // Enforce RBAC: Only managers/admins can update shipments
    const user = await requireManager(ctx);

    // Get the current shipment (validates company access)
    const shipment = await requireCompanyShipment(ctx, args.id);

    // Validation: Cannot update if already delivered, failed, or cancelled
    if (["delivered", "failed", "cancelled"].includes(shipment.status)) {
      throw new Error(
        `Cannot update shipment with status '${shipment.status}': Shipment is ${shipment.status}`
      );
    }

    // Validation: Cannot update time windows if already in transit
    if (
      shipment.status === "in_transit" &&
      (args.updates.pickupTimeWindow || args.updates.deliveryTimeWindow)
    ) {
      throw new Error(
        "Cannot update time windows: Shipment is already in transit"
      );
    }

    // Validation: Cannot update package details if already picked up
    if (
      (shipment.status === "in_transit" || shipment.status === "assigned") &&
      args.updates.packageDetails
    ) {
      throw new Error(
        "Cannot update package details: Shipment has been assigned or is in transit"
      );
    }

    // Validation: Time window logic if being updated
    if (args.updates.pickupTimeWindow) {
      if (args.updates.pickupTimeWindow.start >= args.updates.pickupTimeWindow.end) {
        throw new Error("Invalid pickup time window: Start must be before end");
      }
    }

    if (args.updates.deliveryTimeWindow) {
      if (args.updates.deliveryTimeWindow.start >= args.updates.deliveryTimeWindow.end) {
        throw new Error("Invalid delivery time window: Start must be before end");
      }

      // Check delivery is after pickup
      const pickupEnd =
        args.updates.pickupTimeWindow?.end || shipment.pickupTimeWindow.end;
      if (args.updates.deliveryTimeWindow.start < pickupEnd) {
        throw new Error("Invalid time windows: Delivery must be after pickup");
      }
    }

    // Validation: Package details if being updated
    if (args.updates.packageDetails) {
      if (args.updates.packageDetails.weight <= 0) {
        throw new Error("Invalid package weight: Must be greater than 0");
      }

      if (
        args.updates.packageDetails.dimensions.length <= 0 ||
        args.updates.packageDetails.dimensions.width <= 0 ||
        args.updates.packageDetails.dimensions.height <= 0
      ) {
        throw new Error("Invalid package dimensions: All values must be positive");
      }
    }

    // Build update object with only provided fields
    const updates = {
      ...args.updates,
      updatedAt: Date.now(),
      updatedBy: user.userId,
    };

    // Apply updates
    await ctx.db.patch(args.id, updates);

    // Create audit log with before/after state
    await createAuditLog(
      ctx,
      user,
      "shipment.updated",
      "shipment",
      args.id.toString(),
      {
        before: {
          customerName: shipment.customerName,
          customerPhone: shipment.customerPhone,
          priority: shipment.priority,
        },
        after: {
          customerName: args.updates.customerName ?? shipment.customerName,
          customerPhone: args.updates.customerPhone ?? shipment.customerPhone,
          priority: args.updates.priority ?? shipment.priority,
        },
      },
      {
        trackingNumber: shipment.trackingNumber,
        updatedFields: Object.keys(args.updates),
      }
    );

    // Return updated shipment
    return await ctx.db.get(args.id);
  },
});
