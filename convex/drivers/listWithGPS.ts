/**
 * NEXUS Fleet Management Platform
 *
 * Query: List Drivers with Latest GPS Data
 *
 * Retrieves all drivers for a company with their most recent GPS location.
 * Used by the LiveMapScreen to display real-time driver tracking.
 *
 * Auth: Requires manager or admin role
 * Scoping: Results filtered by authenticated user's company
 */

import { v } from "convex/values";

import { query } from "../_generated/server";
import { requireManager } from "../lib/auth";

/**
 * Driver with GPS location interface
 *
 * Combines driver profile data with the most recent GPS log entry
 * for real-time tracking on the live operations map.
 */
interface DriverWithGPS {
  _id: string;
  name: string;
  phone: string;
  status: "active" | "on_route" | "en_route_to_pickup" | "delayed" | "offline" | "idle";
  currentLocation?: {
    lat: number;
    lng: number;
    timestamp: number;
    accuracy: number;
    speed?: number;
    heading?: number;
    isMockLocation?: boolean;
    isVPNDetected?: boolean;
  };
  performanceMetrics: {
    completionRate: number;
    avgDeliveryTime: number;
    fraudIncidents: number;
  };
}

/**
 * List all drivers for the company with their latest GPS data
 *
 * This query:
 * 1. Fetches all drivers for the company
 * 2. For each driver, fetches the most recent GPS log entry
 * 3. Combines driver profile with GPS location data
 * 4. Returns only drivers with recent GPS data (within last 24 hours)
 *
 * @param ctx - Convex query context
 * @param args.companyId - Company ID to filter by
 * @param args.status - Optional status filter (default: all active drivers)
 * @returns Array of drivers with GPS location data
 *
 * @example
 * ```typescript
 * const drivers = await ctx.runQuery("drivers:listWithGPS", {
 *   companyId: "comp_123",
 *   status: "on_route"
 * });
 * ```
 */
export default query({
  args: {
    companyId: v.id("companies"),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Enforce RBAC: Only managers/admins can list drivers with GPS
    const user = await requireManager(ctx);

    // Verify the company ID matches the user's company
    if (user.companyId !== args.companyId) {
      throw new Error("Forbidden: Cannot access drivers from other companies");
    }

    // Query drivers by company
    let driversQuery = ctx.db
      .query("drivers")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId));

    // Filter by status if specified
    if (args.status) {
      driversQuery = driversQuery.filter((q) =>
        q.eq(q.field("status"), args.status as string)
      );
    }

    const drivers = await driversQuery.collect();

    // Fetch latest GPS data for each driver
    const driversWithGPS: DriverWithGPS[] = await Promise.all(
      drivers.map(async (driver) => {
        // Get the most recent GPS log for this driver
        const gpsLogs = await ctx.db
          .query("gps_logs")
          .withIndex("by_driver_time", (q) =>
            q.eq("driverId", driver._id).order("desc")
          )
          .take(1);

        const latestGPS = gpsLogs[0];

        // Only include drivers with GPS data from the last 24 hours
        const twentyFourHoursAgo = Date.now() - 24 * 60 * 60 * 1000;
        if (!latestGPS || latestGPS.timestamp < twentyFourHoursAgo) {
          return null;
        }

        // Safely access performance metrics with defaults
        const metrics = driver.performanceMetrics ?? {
          completionRate: 0,
          avgDeliveryTime: 0,
          fraudIncidents: 0,
        };

        return {
          _id: driver._id,
          name: driver.name,
          phone: driver.phone,
          status: driver.status as "active" | "on_route" | "en_route_to_pickup" | "delayed" | "offline" | "idle",
          currentLocation: {
            lat: latestGPS.coordinates.lat,
            lng: latestGPS.coordinates.lng,
            timestamp: latestGPS.timestamp,
            accuracy: latestGPS.accuracy,
            speed: latestGPS.speed ?? undefined,
            heading: latestGPS.heading ?? undefined,
            isMockLocation: latestGPS.isMockLocation,
            isVPNDetected: latestGPS.isVPNDetected,
          },
          performanceMetrics: {
            completionRate: metrics.completionRate,
            avgDeliveryTime: metrics.avgDeliveryTime,
            fraudIncidents: metrics.fraudIncidents,
          },
        };
      })
    );

    // Filter out null values (drivers without recent GPS data)
    return driversWithGPS.filter((driver) => driver !== null) as DriverWithGPS[];
  },
});
