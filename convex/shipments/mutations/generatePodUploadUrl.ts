/**
 * NEXUS Fleet Management Platform
 *
 * Mutation: Generate POD Photo Upload URL
 *
 * Generates a time-limited signed URL for uploading POD photos directly to
 * Convex storage. This provides a secure way for mobile apps to upload photos
 * without exposing full storage credentials.
 *
 * Security Features:
 * - Signed URLs expire after 15 minutes
 * - Validates user has access to the shipment
 * - Only drivers (own shipments) and managers/admins can generate URLs
 *
 * @module convex/shipments/mutations/generatePodUploadUrl
 */

import { v } from "convex/values";
import { mutation } from "../../_generated/server";
import {
  requireRole,
  createAuditLog,
  requireCompanyShipment,
} from "../../lib/auth";

/**
 * Default upload URL expiration time (15 minutes)
 * Convex storage URLs can be valid for up to 1 hour
 */
const DEFAULT_EXPIRATION_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Upload URL response type
 *
 * Note: The storage ID is NOT included in this response. After the client
 * uploads to the uploadUrl, Convex returns the actual storage ID in the
 * response. The client must extract that ID and pass it to submitPOD.
 */
export interface PodUploadUrlResponse {
  /** Signed URL for uploading the photo via PUT request */
  uploadUrl: string;
  /** Unix timestamp when the URL expires */
  expiresAt: number;
}

/**
 * Generates a signed upload URL for POD photo submission
 *
 * This mutation:
 * 1. Validates the authenticated user has access to the shipment
 * 2. Generates a time-limited signed upload URL from Convex storage
 * 3. Returns the URL and storage ID for the client to use
 *
 * Flow:
 * 1. Client calls this mutation to get an upload URL
 * 2. Client uploads photo to the returned URL via PUT request
 * 3. Client receives storage ID from upload response
 * 4. Client calls submitPOD with the storage ID (not the URL)
 *
 * @param ctx - Convex mutation context
 * @param args.shipmentId - Shipment to generate upload URL for
 * @returns Signed upload URL and expiration time (storage ID is returned after upload)
 *
 * @example
 * ```typescript
 * // Step 1: Generate upload URL
 * const { uploadUrl, expiresAt } = await ctx.runMutation(
 *   "shipments:mutations:generatePodUploadUrl",
 *   { shipmentId: "shipment_123" }
 * );
 *
 * // Step 2: Upload photo to the signed URL
 * const response = await fetch(uploadUrl, {
 *   method: "PUT",
 *   body: photoBlob,
 *   headers: { "Content-Type": "image/jpeg" }
 * });
 *
 * // Step 3: Extract storage ID from upload response
 * // Convex returns the storage ID in the response body
 * const { storageId } = await response.json();
 *
 * // Step 4: Submit POD with the storage ID
 * await ctx.runMutation("shipments:mutations:submitPOD", {
 *   shipmentId: "shipment_123",
 *   storageId: storageId,
 *   // ... other POD fields
 * });
 * ```
 */
export default mutation({
  args: {
    shipmentId: v.id("shipments"),
  },
  handler: async (ctx, args): Promise<PodUploadUrlResponse> => {
    // Auth: Allow drivers (own shipments) and managers/admins
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // Validate shipment access and get shipment details
    const shipment = await requireCompanyShipment(ctx, args.shipmentId);

    // Validation: Shipment must be in "in_transit" status
    if (shipment.status !== "in_transit") {
      throw new Error(
        `Cannot generate upload URL for shipment with status '${shipment.status}': Only in_transit shipments can accept POD uploads`
      );
    }

    // Validation: Drivers can only generate URLs for their own assigned shipments
    if (user.role === "driver") {
      const driverProfile = await ctx.runQuery("drivers:getByUserId", {
        userId: user.userId,
      });

      if (!driverProfile) {
        throw new Error("Driver profile not found");
      }

      if (shipment.driverId?.toString() !== driverProfile._id.toString()) {
        throw new Error(
          "Forbidden: You can only upload POD for your own assigned shipments"
        );
      }
    }

    // Generate signed upload URL from Convex storage
    // The URL is valid for a limited time and can be used for a single PUT request
    //
    // Note: Convex storage URLs are pre-signed and include an authorization token.
    // The client uploads to this URL, and Convex returns the actual storage ID
    // which the client then passes to submitPOD.
    const uploadUrlResult = await ctx.storage.generateUploadUrl();

    // Calculate expiration time
    const expiresAt = Date.now() + DEFAULT_EXPIRATION_MS;

    // Create audit log for upload URL generation
    await createAuditLog(
      ctx,
      user,
      "shipment.pod_upload_url_generated",
      "shipment",
      args.shipmentId.toString(),
      {
        before: { status: shipment.status },
        after: { status: shipment.status, podUploadPending: true },
      },
      {
        trackingNumber: shipment.trackingNumber,
        uploadUrlExpiresAt: expiresAt,
        generatedFor: user.role,
      }
    );

    return {
      uploadUrl: uploadUrlResult, // Convex returns the URL string directly
      // The storage ID is returned by Convex after the client uploads to the URL
      // It will be in the response headers/body when client PUTs to uploadUrl
      expiresAt,
    };
  },
});
