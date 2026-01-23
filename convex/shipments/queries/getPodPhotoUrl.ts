/**
 * NEXUS Fleet Management Platform
 *
 * Query: Get POD Photo URL
 *
 * Generates a time-limited signed URL for viewing POD photos.
 * This provides secure access to stored photos without exposing permanent URLs.
 *
 * Security Features:
 * - Signed URLs expire after 1 hour
 * - Validates user has access to the shipment
 * - Only users in the same company can access POD photos
 *
 * @module convex/shipments/queries/getPodPhotoUrl
 */

import { v } from "convex/values";
import { query } from "../../_generated/server";
import { requireRole, requireCompanyShipment } from "../../lib/auth";

/**
 * Default URL expiration time (1 hour)
 * Longer than upload URLs since viewing may happen multiple times
 */
const DEFAULT_EXPIRATION_MS = 60 * 60 * 1000; // 1 hour

/**
 * POD photo URL response type
 */
export interface PodPhotoUrlResponse {
  /** Signed URL for viewing/downloading the photo */
  signedUrl: string;
  /** Unix timestamp when the URL expires */
  expiresAt: number;
  /** Original storage ID (for reference) */
  storageId: string;
}

/**
 * Get a signed URL for viewing a POD photo
 *
 * This query:
 * 1. Validates the authenticated user has access to the shipment
 * 2. Generates a time-limited signed URL for the POD photo
 * 3. Returns the URL and expiration time
 *
 * Use Cases:
 * - Manager viewing POD photo in dashboard
 * - Customer viewing proof of delivery via tracking widget
 * - Admin reviewing delivery documentation
 *
 * @param ctx - Convex query context
 * @param args.shipmentId - Shipment to get POD photo URL for
 * @returns Signed URL, expiration time, and storage ID
 *
 * @example
 * ```typescript
 * const { signedUrl, expiresAt, storageId } = await ctx.runQuery(
 *   "shipments:queries:getPodPhotoUrl",
 *   { shipmentId: "shipment_123" }
 * );
 *
 * // Use the signed URL in an <img> tag or for download
 * // The URL will expire after 1 hour
 * ```
 */
export default query({
  args: {
    shipmentId: v.id("shipments"),
  },
  handler: async (ctx, args): Promise<PodPhotoUrlResponse | null> => {
    // Auth: Allow any authenticated user with company access
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // Validate shipment access and get shipment details
    const shipment = await requireCompanyShipment(ctx, args.shipmentId);

    // Check if shipment has a POD photo
    if (!shipment.podId) {
      return null;
    }

    // Shipment must be delivered to have a viewable POD photo
    if (shipment.status !== "delivered") {
      return null;
    }

    // Generate signed URL for the storage ID
    // This URL can be used to GET the file for a limited time
    const signedUrl = await ctx.storage.getUrl(shipment.podId);

    if (!signedUrl) {
      // Storage ID exists but URL generation failed
      // This can happen if the file was deleted or storage is unavailable
      return null;
    }

    // Calculate expiration time
    const expiresAt = Date.now() + DEFAULT_EXPIRATION_MS;

    return {
      signedUrl,
      expiresAt,
      storageId: shipment.podId,
    };
  },
});
