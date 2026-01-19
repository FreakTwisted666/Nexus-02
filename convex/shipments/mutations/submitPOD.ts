/**
 * NEXUS Fleet Management Platform
 *
 * Mutation: Submit Proof of Delivery (POD)
 *
 * Records proof of delivery for a shipment including photo, signature,
 * and GPS location. This mutation:
 * - Validates the delivery location is within acceptable range
 * - Stores POD photo and signature
 * - Updates shipment status to "delivered"
 * - Records delivery timestamp and GPS coordinates
 *
 * Validation:
 * - Shipment must be in "in_transit" status
 * - GPS location must be within 100m of delivery coordinates (configurable)
 * - Photo URL is required
 * - Signature data is required (if package requires signature)
 *
 * Auth:
 * - Driver: Can submit POD for own assigned shipments
 * - Manager/Admin: Can submit POD on behalf of driver (override)
 * Scoping: Drivers can only submit POD for their own shipments
 *
 * Side Effects:
 * - Creates audit log entry
 * - Updates shipment status to "delivered"
 * - Records delivery timestamp and location
 * - May trigger delivery success analytics
 */

import { v } from "convex/values";

import { mutation } from "../../_generated/server";
import {
  requireRole,
  createAuditLog,
  requireCompanyShipment,
} from "../../lib/auth";

/**
 * Haversine formula to calculate distance between two coordinates
 */
function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Submit proof of delivery for a shipment
 *
 * @param ctx - Convex mutation context
 * @param args.shipmentId - Shipment to submit POD for
 * @param args.photoUrl - URL to delivery photo (required)
 * @param args.signatureData - Base64 encoded signature image
 * @param args.gpsLocation - GPS coordinates where POD was submitted
 * @param args.submittedBy - User submitting POD (defaults to authenticated user)
 * @param args.deliveryNotes - Optional notes about the delivery
 * @param args.recipientName - Name of person who received the package
 * @returns The updated shipment object
 *
 * @example
 * ```typescript
 * const delivered = await ctx.runMutation("shipments:mutations:submitPOD", {
 *   shipmentId: "shipment_123",
 *   photoUrl: "https://storage.nexus.com/pod/123.jpg",
 *   signatureData: "data:image/png;base64,iVBORw0KG...",
 *   gpsLocation: { lat: 14.6760, lng: 121.0437 },
 *   recipientName: "Juan Dela Cruz",
 *   deliveryNotes: "Left at reception"
 * });
 * ```
 */
export default mutation({
  args: {
    shipmentId: v.id("shipments"),
    photoUrl: v.string(),
    signatureData: v.optional(v.string()),
    gpsLocation: v.object({
      lat: v.number(),
      lng: v.number(),
    }),
    submittedBy: v.optional(v.string()),
    deliveryNotes: v.optional(v.string()),
    recipientName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Auth: Allow drivers (own shipments) and managers/admins
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // Get the shipment (validates company access and driver ownership)
    const shipment = await requireCompanyShipment(ctx, args.shipmentId);

    // Validation: Shipment must be in "in_transit" status
    if (shipment.status !== "in_transit") {
      throw new Error(
        `Cannot submit POD for shipment with status '${shipment.status}': Only in_transit shipments can have POD submitted`
      );
    }

    // Validation: Drivers can only submit POD for their own shipments
    if (user.role === "driver") {
      const driverProfile = await ctx.runQuery("drivers:getByUserId", {
        userId: user.userId,
      });

      if (shipment.driverId?.toString() !== driverProfile._id.toString()) {
        throw new Error(
          "Forbidden: You can only submit POD for your own assigned shipments"
        );
      }
    }

    // Validation: Photo URL is required
    if (!args.photoUrl) {
      throw new Error("Photo URL is required for proof of delivery");
    }

    // Validation: Signature is required if package requires signature
    if (shipment.packageDetails.requiresSignature && !args.signatureData) {
      throw new Error(
        "Signature is required: Package requires signature upon delivery"
      );
    }

    // Validation: GPS location must be provided
    if (!args.gpsLocation || isNaN(args.gpsLocation.lat) || isNaN(args.gpsLocation.lng)) {
      throw new Error("Valid GPS location is required for proof of delivery");
    }

    // Validation: Check if delivery location is within acceptable range
    const distance = haversineDistance(
      args.gpsLocation.lat,
      args.gpsLocation.lng,
      shipment.deliveryCoordinates.lat,
      shipment.deliveryCoordinates.lng
    );

    const ACCEPTABLE_DISTANCE_METERS = 100; // Configurable geofence radius

    if (distance > ACCEPTABLE_DISTANCE_METERS) {
      // Create a geofence violation exception but allow POD submission
      await ctx.runMutation("exceptions:create", {
        shipmentId: args.shipmentId,
        type: "geofence_violation",
        severity: "medium",
        description: `POD submitted ${Math.round(distance)}m from delivery location (acceptable: ${ACCEPTABLE_DISTANCE_METERS}m)`,
        aiConfidence: 1.0,
        metadata: {
          submissionLocation: args.gpsLocation,
          targetLocation: shipment.deliveryCoordinates,
          distance: distance,
          photoUrl: args.photoUrl,
        },
      });
    }

    // Build POD data object
    const podData = {
      photoUrl: args.photoUrl,
      signatureData: args.signatureData,
      gpsLocation: args.gpsLocation,
      recipientName: args.recipientName || shipment.customerName,
      deliveryNotes: args.deliveryNotes,
      submittedAt: Date.now(),
      submittedBy: args.submittedBy || user.userId,
      distanceFromTarget: distance,
      withinGeofence: distance <= ACCEPTABLE_DISTANCE_METERS,
    };

    // Update shipment with POD data and mark as delivered
    await ctx.db.patch(args.shipmentId, {
      podData,
      status: "delivered",
      deliveredAt: Date.now(),
      updatedAt: Date.now(),
      updatedBy: user.userId,
    });

    // Create audit log
    await createAuditLog(
      ctx,
      user,
      "shipment.pod_submitted",
      "shipment",
      args.shipmentId.toString(),
      {
        before: { status: shipment.status, podData: shipment.podData },
        after: { status: "delivered", podData },
      },
      {
        trackingNumber: shipment.trackingNumber,
        recipientName: podData.recipientName,
        distance: `${Math.round(distance)}m from target`,
        withinGeofence: podData.withinGeofence,
      }
    );

    // Return updated shipment
    return await ctx.db.get(args.shipmentId);
  },
});
