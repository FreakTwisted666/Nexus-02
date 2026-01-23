/**
 * NEXUS Fleet Management Platform
 *
 * Mutation: Create Shipment
 *
 * Creates a new shipment in the system. This is the primary entry point
 * for adding new delivery orders to the NEXUS platform.
 *
 * Validation:
 * - Coordinates must exist for both pickup and delivery
 * - Time windows must be logical (pickup before delivery)
 * - Required fields must be present
 *
 * Auth: Requires manager or admin role
 * Scoping: Shipment is created in the user's company
 *
 * Side Effects:
 * - Creates audit log entry
 * - Triggers AI auto-dispatch if enabled
 */

import { v } from "convex/values";

import { mutation } from "../../_generated/server";
import { requireManager, createAuditLog } from "../../lib/auth";

/**
 * Create a new shipment
 *
 * @param ctx - Convex mutation context
 * @param args - Shipment data
 * @returns The ID of the newly created shipment
 *
 * @example
 * ```typescript
 * const shipmentId = await ctx.runMutation("shipments:mutations:create", {
 *   trackingNumber: "NXS-2024-001234",
 *   customerName: "Juan Dela Cruz",
 *   customerPhone: "+639123456789",
 *   pickupAddress: "123 Market Street, Manila",
 *   pickupCoordinates: { lat: 14.5995, lng: 120.9842 },
 *   deliveryAddress: "456 Avenue A, Quezon City",
 *   deliveryCoordinates: { lat: 14.6760, lng: 121.0437 },
 *   pickupTimeWindow: { start: 1704067200000, end: 1704070800000 },
 *   deliveryTimeWindow: { start: 1704081600000, end: 1704092400000 },
 *   packageDetails: {
 *     weight: 5.2,
 *     dimensions: { length: 30, width: 20, height: 15 },
 *     description: "Electronics - Fragile",
 *     value: 15000,
 *     requiresSignature: true
 *   },
 *   priority: "normal",
 *   specialInstructions: "Call 30 minutes before delivery",
 *   notes: "Customer requested afternoon delivery"
 * });
 * ```
 */
export default mutation({
  args: {
    customerId: v.id("customers"),
    trackingNumber: v.optional(v.string()),
    pickupAddress: v.string(),
    pickupCoordinates: v.object({
      lat: v.number(),
      lng: v.number(),
    }),
    pickupTimeWindow: v.object({
      start: v.number(),
      end: v.number(),
    }),
    deliveryAddress: v.string(),
    deliveryCoordinates: v.object({
      lat: v.number(),
      lng: v.number(),
    }),
    deliveryTimeWindow: v.object({
      start: v.number(),
      end: v.number(),
    }),
    deliveryInstructions: v.optional(v.string()),
    packageWeight: v.number(),
    packageDimensions: v.optional(v.object({
      l: v.number(),
      w: v.number(),
      h: v.number(),
    })),
    packageDescription: v.string(),
    priority: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Enforce RBAC: Only managers/admins can create shipments
    const user = await requireManager(ctx);

    // Validate customer belongs to user's company
    const customer = await ctx.db.get(args.customerId);
    if (!customer) {
      throw new Error("Customer not found");
    }
    if (customer.companyId !== user.companyId) {
      throw new Error("Forbidden: Customer does not belong to your company");
    }

    // Validation: Coordinates must exist
    if (
      !args.pickupCoordinates ||
      !args.deliveryCoordinates ||
      isNaN(args.pickupCoordinates.lat) ||
      isNaN(args.pickupCoordinates.lng) ||
      isNaN(args.deliveryCoordinates.lat) ||
      isNaN(args.deliveryCoordinates.lng)
    ) {
      throw new Error("Invalid coordinates: Both pickup and delivery coordinates are required");
    }

    // Validation: Coordinate ranges (Philippines: lat 4-22, lng 116-128)
    const philLatRange = { min: 4, max: 22 };
    const philLngRange = { min: 116, max: 128 };

    if (
      args.pickupCoordinates.lat < philLatRange.min ||
      args.pickupCoordinates.lat > philLatRange.max ||
      args.pickupCoordinates.lng < philLngRange.min ||
      args.pickupCoordinates.lng > philLngRange.max ||
      args.deliveryCoordinates.lat < philLatRange.min ||
      args.deliveryCoordinates.lat > philLatRange.max ||
      args.deliveryCoordinates.lng < philLngRange.min ||
      args.deliveryCoordinates.lng > philLngRange.max
    ) {
      throw new Error("Invalid coordinates: Coordinates must be within Philippines bounds");
    }

    // Validation: Time windows must be logical
    if (args.pickupTimeWindow.start >= args.pickupTimeWindow.end) {
      throw new Error("Invalid pickup time window: Start time must be before end time");
    }

    if (args.deliveryTimeWindow.start >= args.deliveryTimeWindow.end) {
      throw new Error("Invalid delivery time window: Start time must be before end time");
    }

    if (args.deliveryTimeWindow.start < args.pickupTimeWindow.end) {
      throw new Error("Invalid time windows: Delivery must be after pickup window");
    }

    // Validation: Time windows must be in the future
    const now = Date.now();
    if (args.pickupTimeWindow.start < now) {
      throw new Error("Invalid pickup time window: Pickup time must be in the future");
    }

    // Validation: Package weight
    if (args.packageWeight <= 0) {
      throw new Error("Invalid package weight: Must be greater than 0");
    }

    // Validation: Package dimensions if provided
    if (args.packageDimensions) {
      if (
        args.packageDimensions.l <= 0 ||
        args.packageDimensions.w <= 0 ||
        args.packageDimensions.h <= 0
      ) {
        throw new Error("Invalid package dimensions: All values must be greater than 0");
      }
    }

    // Generate tracking number if not provided
    const trackingNumber =
      args.trackingNumber || `NXS-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

    // Create the shipment
    const shipmentId = await ctx.db.insert("shipments", {
      companyId: user.companyId,
      customerId: args.customerId,
      trackingNumber,
      status: "pending",
      priority: args.priority || "normal",
      pickup: {
        address: args.pickupAddress,
        coordinates: args.pickupCoordinates,
        timeWindow: args.pickupTimeWindow,
      },
      delivery: {
        address: args.deliveryAddress,
        coordinates: args.deliveryCoordinates,
        timeWindow: args.deliveryTimeWindow,
        instructions: args.deliveryInstructions,
      },
      package: {
        weight: args.packageWeight,
        dimensions: args.packageDimensions,
        description: args.packageDescription,
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
      updatedBy: user.userId,
    });

    // Create audit log
    await createAuditLog(
      ctx,
      user,
      "shipment.created",
      "shipment",
      shipmentId.toString(),
      { after: { trackingNumber, status: "pending" } },
      {
        customerName: customer.name,
        pickupAddress: args.pickupAddress,
        deliveryAddress: args.deliveryAddress,
      }
    );

    return shipmentId;
  },
});
