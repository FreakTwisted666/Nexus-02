/**
 * NEXUS Fleet Management Platform
 *
 * Public Tracking Query - Customer-facing tracking lookup
 *
 * Provides shipment status information using a public tracking token.
 * No authentication required - this is the customer-facing API.
 *
 * @module convex/tracking_tokens/publicTracking
 */

import { v } from "convex/values";
import { query } from "../_generated/server";
import { Doc } from "../_generated/dataModel";

/**
 * Timeline entry type for public tracking API
 */
export interface TimelineEntry {
  status: string;
  timestamp: number;
  description: string;
}

/**
 * Status descriptions in English and Tagalog
 */
const STATUS_DESCRIPTIONS: Record<string, { en: string; tl: string }> = {
  pending: {
    en: "Waiting for driver assignment",
    tl: "Naghihintay ng driver",
  },
  assigned: {
    en: "Driver assigned",
    tl: "May driver na",
  },
  in_transit: {
    en: "Package is on the way",
    tl: "Nasa daan ang padala",
  },
  delivered: {
    en: "Package delivered",
    tl: "Naihatid na ang padala",
  },
  failed: {
    en: "Delivery attempted - will retry",
    tl: "Hindi maabot - muling subukan",
  },
  cancelled: {
    en: "Delivery cancelled",
    tl: "Kinansela ang paghahatid",
  },
};

/**
 * Public tracking query - no authentication required
 * Returns shipment status for a given tracking token
 *
 * This is the core of the customer-facing tracking API.
 * Data is intentionally limited to avoid exposing sensitive information.
 */
export const publicTracking = query({
  args: {
    token: v.string(),
  },
  handler: async (ctx, args) => {
    // Find the tracking token
    const trackingToken = await ctx.db
      .query("tracking_tokens")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!trackingToken) {
      throw new Error("Tracking number not found");
    }

    if (!trackingToken.active) {
      throw new Error("Tracking number has been deactivated");
    }

    // Check expiration
    if (trackingToken.expiresAt && trackingToken.expiresAt < Date.now()) {
      throw new Error("Tracking number has expired");
    }

    // Get the shipment
    const shipment = await ctx.db.get(trackingToken.shipmentId);
    if (!shipment) {
      throw new Error("Shipment not found");
    }

    // Update last accessed timestamp
    await ctx.db.patch(trackingToken._id, {
      lastAccessedAt: Date.now(),
    });

    // Get customer for location info
    const customer = await ctx.db.get(shipment.customerId);

    // Build timeline from status changes
    const timeline = buildTimeline(shipment);

    // Determine current location (city/province from delivery address)
    const currentLocation = customer
      ? {
          city: extractCity(customer.defaultAddress.city),
          province: extractProvince(customer.defaultAddress.city),
        }
      : null;

    // Calculate estimated delivery (if not delivered)
    const estimatedDelivery =
      shipment.status === "delivered"
        ? shipment.deliveredAt
        : shipment.delivery?.timeWindow?.end || null;

    return {
      trackingNumber: trackingToken.token,
      status: shipment.status,
      statusDescription: getStatusDescription(shipment.status),
      estimatedDelivery,
      currentLocation,
      timeline,
      deliveredAt: shipment.deliveredAt || null,
      proofOfDelivery:
        shipment.status === "delivered"
          ? {
              photoUrl: shipment.podId
                ? `/api/v1/pod/${shipment._id}` // Signed URL endpoint
                : null,
              signature: !!shipment.podSignature,
            }
          : null,
    };
  },
});

/**
 * Build timeline from shipment status and timestamps
 */
function buildTimeline(shipment: Doc<"shipments">): TimelineEntry[] {
  const timeline: TimelineEntry[] = [];

  // Created
  timeline.push({
    status: "created",
    timestamp: shipment.createdAt,
    description: "Shipment created",
  });

  // Picked up
  if (shipment.pickedUpAt) {
    timeline.push({
      status: "picked_up",
      timestamp: shipment.pickedUpAt,
      description: "Package picked up",
    });
  }

  // Delivered
  if (shipment.deliveredAt) {
    timeline.push({
      status: "delivered",
      timestamp: shipment.deliveredAt,
      description: "Package delivered",
    });
  }

  // Failed
  if (shipment.failedAt) {
    timeline.push({
      status: "failed",
      timestamp: shipment.failedAt,
      description: shipment.failureReason || "Delivery failed",
    });
  }

  return timeline.sort((a, b) => a.timestamp - b.timestamp);
}

/**
 * Get bilingual status description
 */
function getStatusDescription(status: string): string {
  const desc = STATUS_DESCRIPTIONS[status];
  if (desc) {
    return `${desc.en} / ${desc.tl}`;
  }
  return status;
}

/**
 * Extract city from address string
 * Simple parsing - in production, use a proper address parser
 */
function extractCity(address: string): string {
  // Remove street numbers and barangays
  const parts = address.split(",");
  // Return the second-to-last part (usually city)
  return parts[parts.length - 2]?.trim() || address;
}

/**
 * Extract province from address string
 */
function extractProvince(address: string): string {
  const parts = address.split(",");
  // Return the last part (usually province)
  return parts[parts.length - 1]?.trim() || "";
}

/**
 * Extended tracking query for B2B partners
 * Requires API key authentication (validated at HTTP layer)
 *
 * Returns additional fields: customer name, full address, phone, driver info
 */
export const partnerTracking = query({
  args: {
    trackingNumber: v.string(),
  },
  handler: async (ctx, args) => {
    // Find the tracking token
    const trackingToken = await ctx.db
      .query("tracking_tokens")
      .withIndex("by_token", (q) => q.eq("token", args.trackingNumber))
      .first();

    if (!trackingToken) {
      throw new Error("Tracking number not found");
    }

    // Get the shipment
    const shipment = await ctx.db.get(trackingToken.shipmentId);
    if (!shipment) {
      throw new Error("Shipment not found");
    }

    // Get customer
    const customer = await ctx.db.get(shipment.customerId);

    // Get driver if assigned
    let driver = null;
    let vehicle = null;
    if (shipment.driverId) {
      driver = await ctx.db.get(shipment.driverId);
      if (driver?.assignedVehicleId) {
        vehicle = await ctx.db.get(driver.assignedVehicleId);
      }
    }

    // Mask phone number (show last 4 digits only)
    const maskPhone = (phone: string) => {
      if (!phone || phone.length < 4) return "***-***-****";
      return `***-***-${phone.slice(-4)}`;
    };

    // Build timeline
    const timeline = buildTimeline(shipment);

    return {
      trackingNumber: trackingToken.token,
      status: shipment.status,
      statusDescription: getStatusDescription(shipment.status),
      estimatedDelivery: shipment.delivery?.timeWindow?.end || null,
      currentLocation: customer
        ? {
            city: extractCity(customer.defaultAddress.city),
            province: extractProvince(customer.defaultAddress.city),
          }
        : null,
      timeline,
      deliveredAt: shipment.deliveredAt || null,
      proofOfDelivery:
        shipment.status === "delivered"
          ? {
              photoUrl: shipment.podId
                ? `/api/v1/pod/${shipment._id}`
                : null,
              signature: !!shipment.podSignature,
            }
          : null,
      // B2B-only fields
      customerName: customer?.name || "",
      deliveryAddress: shipment.delivery?.address || "",
      customerPhone: customer ? maskPhone(customer.phone) : "",
      items: [
        {
          description: shipment.package?.description || "",
          weight: shipment.package?.weight || 0,
        },
      ],
      driver: driver
        ? {
            name: driver.name,
            phone: maskPhone(driver.phone),
          }
        : null,
      vehicle: vehicle
        ? {
            plateNumber: vehicle.plateNumber,
            type: vehicle.type,
          }
        : null,
    };
  },
});
