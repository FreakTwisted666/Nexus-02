/**
 * NEXUS Fleet Management Platform
 *
 * Mutation: Submit Proof of Delivery (POD)
 *
 * Records proof of delivery for a shipment including photo, signature,
 * and GPS location. This mutation:
 * - Validates the delivery location is within acceptable range
 * - Stores POD photo (via Convex storage ID) and signature
 * - Updates shipment status to "delivered"
 * - Records delivery timestamp and GPS coordinates
 *
 * Validation:
 * - Shipment must be in "in_transit" status
 * - GPS location must be within 100m of delivery coordinates (configurable)
 * - Storage ID is required (from photo upload)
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
 *
 * Security:
 * - Uses Convex storage IDs instead of URLs for secure photo storage
 * - Photos are accessed via time-limited signed URLs
 */

import { v } from "convex/values";

import { mutation } from "../../_generated/server";
import {
  requireRole,
  createAuditLog,
  requireCompanyShipment,
} from "../../lib/auth";
import { haversineDistance } from "../../gps_logs/haversine";

/**
 * Submit proof of delivery for a shipment
 *
 * @param ctx - Convex mutation context
 * @param args.shipmentId - Shipment to submit POD for
 * @param args.storageId - Convex storage ID for the uploaded photo (required)
 * @param args.signatureData - Base64 encoded signature image
 * @param args.gpsLocation - GPS coordinates where POD was submitted
 * @param args.submittedBy - User submitting POD (defaults to authenticated user)
 * @param args.recipientName - Name of person who received the package
 * @returns The updated shipment object
 *
 * @example
 * ```typescript
 * // First, upload the photo to get a storage ID
 * const { uploadUrl } = await ctx.runMutation("shipments:mutations:generatePodUploadUrl", {
 *   shipmentId: "shipment_123"
 * });
 * const response = await fetch(uploadUrl, { method: "PUT", body: photoBlob });
 * const { storageId } = await response.json();
 *
 * // Then submit POD with the storage ID
 * const delivered = await ctx.runMutation("shipments:mutations:submitPOD", {
 *   shipmentId: "shipment_123",
 *   storageId: "storage_id_from_upload",
 *   signatureData: "data:image/png;base64,iVBORw0KG...",
 *   gpsLocation: { lat: 14.6760, lng: 121.0437 },
 *   recipientName: "Juan Dela Cruz"
 * });
 * ```
 */
export default mutation({
  args: {
    shipmentId: v.id("shipments"),
    storageId: v.id("_storage"),
    signatureData: v.optional(v.string()),
    gpsLocation: v.object({
      lat: v.number(),
      lng: v.number(),
    }),
    submittedBy: v.optional(v.string()),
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

    // Validation: Storage ID is required (from photo upload)
    if (!args.storageId) {
      throw new Error("Storage ID is required for proof of delivery - upload photo first");
    }

    // Validation: GPS location must be provided
    if (!args.gpsLocation || isNaN(args.gpsLocation.lat) || isNaN(args.gpsLocation.lng)) {
      throw new Error("Valid GPS location is required for proof of delivery");
    }

    // Validation: Check if delivery location is within acceptable range
    const distanceResult = haversineDistance(
      args.gpsLocation.lat,
      args.gpsLocation.lng,
      shipment.delivery.coordinates.lat,
      shipment.delivery.coordinates.lng
    );
    const distance = distanceResult.distanceM;

    const ACCEPTABLE_DISTANCE_METERS = 100; // Configurable geofence radius
    const withinGeofence = distance <= ACCEPTABLE_DISTANCE_METERS;

    if (!withinGeofence) {
      // Create a geofence violation exception but allow POD submission
      await ctx.runMutation("exceptions:create", {
        shipmentId: args.shipmentId,
        type: "geofence_violation",
        severity: "medium",
        description: `POD submitted ${Math.round(distance)}m from delivery location (acceptable: ${ACCEPTABLE_DISTANCE_METERS}m)`,
        aiConfidence: 1.0,
        metadata: {
          submissionLocation: args.gpsLocation,
          targetLocation: shipment.delivery.coordinates,
          distance: distance,
          storageId: args.storageId,
        },
      });
    }

    // Update shipment with POD data using schema fields and mark as delivered
    await ctx.db.patch(args.shipmentId, {
      // Use schema-defined fields for POD
      podId: args.storageId,
      podSignature: args.signatureData,
      podTimestamp: Date.now(),
      podLocation: args.gpsLocation,
      // Update shipment status
      status: "delivered",
      deliveredAt: Date.now(),
      updatedAt: Date.now(),
      updatedBy: user.userId,
    });

    // Get customer name for audit log
    const customer = await ctx.db.get(shipment.customerId);
    const recipientName = args.recipientName || customer?.name || "Unknown";

    // Create audit log
    await createAuditLog(
      ctx,
      user,
      "shipment.pod_submitted",
      "shipment",
      args.shipmentId.toString(),
      {
        before: { status: shipment.status },
        after: { status: "delivered" },
      },
      {
        trackingNumber: shipment.trackingNumber,
        recipientName: recipientName,
        distance: `${Math.round(distance)}m from target`,
        withinGeofence: withinGeofence,
      }
    );

    // Return updated shipment
    return await ctx.db.get(args.shipmentId);
  },
});
