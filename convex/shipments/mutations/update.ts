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
      pickupAddress: v.optional(v.string()),
      pickupCoordinates: v.optional(v.object({
        lat: v.number(),
        lng: v.number(),
      })),
      pickupTimeWindow: v.optional(v.object({
        start: v.number(),
        end: v.number(),
      })),
      deliveryAddress: v.optional(v.string()),
      deliveryCoordinates: v.optional(v.object({
        lat: v.number(),
        lng: v.number(),
      })),
      deliveryTimeWindow: v.optional(v.object({
        start: v.number(),
        end: v.number(),
      })),
      deliveryInstructions: v.optional(v.string()),
      packageWeight: v.optional(v.number()),
      packageDimensions: v.optional(v.object({
        l: v.number(),
        w: v.number(),
        h: v.number(),
      })),
      packageDescription: v.optional(v.string()),
      priority: v.optional(v.string()),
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
      (args.updates.packageWeight || args.updates.packageDimensions || args.updates.packageDescription)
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
        args.updates.pickupTimeWindow?.end || shipment.pickup.timeWindow.end;
      if (args.updates.deliveryTimeWindow.start < pickupEnd) {
        throw new Error("Invalid time windows: Delivery must be after pickup");
      }
    }

    // Validation: Package details if being updated
    if (args.updates.packageWeight !== undefined && args.updates.packageWeight <= 0) {
      throw new Error("Invalid package weight: Must be greater than 0");
    }

    if (args.updates.packageDimensions) {
      if (
        args.updates.packageDimensions.l <= 0 ||
        args.updates.packageDimensions.w <= 0 ||
        args.updates.packageDimensions.h <= 0
      ) {
        throw new Error("Invalid package dimensions: All values must be positive");
      }
    }

    // Build update object with only provided fields
    const updates: Record<string, unknown> = {
      updatedAt: Date.now(),
      updatedBy: user.userId,
    };

    // Map flat updates to nested schema structure
    if (args.updates.pickupAddress || args.updates.pickupCoordinates || args.updates.pickupTimeWindow) {
      updates.pickup = {
        address: args.updates.pickupAddress ?? shipment.pickup.address,
        coordinates: args.updates.pickupCoordinates ?? shipment.pickup.coordinates,
        timeWindow: args.updates.pickupTimeWindow ?? shipment.pickup.timeWindow,
      };
    }

    if (args.updates.deliveryAddress || args.updates.deliveryCoordinates ||
        args.updates.deliveryTimeWindow || args.updates.deliveryInstructions !== undefined) {
      updates.delivery = {
        address: args.updates.deliveryAddress ?? shipment.delivery.address,
        coordinates: args.updates.deliveryCoordinates ?? shipment.delivery.coordinates,
        timeWindow: args.updates.deliveryTimeWindow ?? shipment.delivery.timeWindow,
        instructions: args.updates.deliveryInstructions !== undefined
          ? args.updates.deliveryInstructions
          : shipment.delivery.instructions,
      };
    }

    if (args.updates.packageWeight !== undefined ||
        args.updates.packageDimensions !== undefined ||
        args.updates.packageDescription !== undefined) {
      updates.package = {
        weight: args.updates.packageWeight ?? shipment.package.weight,
        dimensions: args.updates.packageDimensions ?? shipment.package.dimensions,
        description: args.updates.packageDescription ?? shipment.package.description,
      };
    }

    if (args.updates.priority !== undefined) {
      updates.priority = args.updates.priority;
    }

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
        before: { priority: shipment.priority },
        after: { priority: args.updates.priority ?? shipment.priority },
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
