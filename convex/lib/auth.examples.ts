/**
 * NEXUS Authentication & Authorization Examples
 *
 * This file demonstrates how to use the auth module throughout the NEXUS platform.
 *
 * @module convex/lib/auth.examples
 */

import { v } from "convex/values";

import { query, mutation, action } from "../_generated/server";

import type {
  AuthError} from "./auth";
import {
  requireRole,
  requireManager,
  requireAdmin,
  canAccessDriverData,
  requireCompanyShipment,
  createAuditLog,
  isAuthError,
} from "./auth";

// ============================================================================
// EXAMPLE 1: Manager-Only Query - List Company Shipments
// ============================================================================

/**
 * Lists all shipments for the manager's company
 *
 * Only users with 'manager' or 'admin' role can access this endpoint.
 * The auth module automatically scoping data to the user's company.
 */
export const listCompanyShipments = query({
  args: {
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Require manager or admin role
    const user = await requireManager(ctx);

    // All queries automatically scoped to user's company
    let shipmentsQuery = ctx.db
      .query("shipments")
      .withIndex("by_company", (q) => q.eq("companyId", user.companyId));

    // Filter by status if provided
    if (args.status) {
      shipmentsQuery = shipmentsQuery.filter((q) =>
        q.eq(q.field("status"), args.status)
      );
    }

    const shipments = await shipmentsQuery.collect();

    return {
      shipments,
      user: {
        name: user.name,
        role: user.role,
        company: user.companyId,
      },
    };
  },
});

// ============================================================================
// EXAMPLE 2: Driver-Only Query - Get Assigned Routes
// ============================================================================

/**
 * Retrieves routes assigned to the authenticated driver
 *
 * Drivers can only see their own routes. This is enforced by
 * the auth module and the query logic.
 */
export const getMyRoutes = query({
  args: {},
  handler: async (ctx, args) => {
    // Require driver role (only drivers can access)
    const user = await requireRole(ctx, ["driver"]);

    // Get driver profile
    const driver = await ctx.runQuery("drivers:getByUserId", {
      userId: user.userId,
    });

    if (!driver) {
      throw new Error("Driver profile not found");
    }

    // Get routes for this driver
    const routes = await ctx.db
      .query("routes")
      .withIndex("by_driver", (q) =>
        q.eq("driverId", driver._id).eq("status", "active")
      )
      .collect();

    return {
      routes,
      driver: {
        name: driver.name,
        status: driver.status,
      },
    };
  },
});

// ============================================================================
// EXAMPLE 3: Manager Mutation - Create New Shipment
// ============================================================================

/**
 * Creates a new shipment for the manager's company
 *
 * Demonstrates audit logging and authorization in mutations.
 */
export const createShipment = mutation({
  args: {
    customerId: v.id("customers"),
    pickupAddress: v.string(),
    pickupCoordinates: v.object({
      lat: v.number(),
      lng: v.number(),
    }),
    deliveryAddress: v.string(),
    deliveryCoordinates: v.object({
      lat: v.number(),
      lng: v.number(),
    }),
    packageWeight: v.number(),
    packageDescription: v.string(),
    priority: v.string(),
  },
  handler: async (ctx, args) => {
    // Require manager or admin role
    const user = await requireManager(ctx);

    // Verify customer belongs to user's company
    const customer = await ctx.db.get(args.customerId);
    if (!customer || customer.companyId !== user.companyId) {
      throw new Error("Invalid customer for your company");
    }

    // Create the shipment
    const shipmentId = await ctx.db.insert("shipments", {
      companyId: user.companyId,
      customerId: args.customerId,
      status: "pending",
      priority: args.priority,
      pickup: {
        address: args.pickupAddress,
        coordinates: args.pickupCoordinates,
        timeWindow: {
          start: Date.now(),
          end: Date.now() + 86400000, // 24 hours from now
        },
      },
      delivery: {
        address: args.deliveryAddress,
        coordinates: args.deliveryCoordinates,
        timeWindow: {
          start: Date.now(),
          end: Date.now() + 86400000,
        },
      },
      package: {
        weight: args.packageWeight,
        description: args.packageDescription,
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Create audit log
    await createAuditLog(
      ctx,
      user,
      "shipment.created",
      "shipment",
      shipmentId.toString(),
      undefined,
      {
        source: "manager_app",
        customerId: args.customerId.toString(),
      }
    );

    return { success: true, shipmentId };
  },
});

// ============================================================================
// EXAMPLE 4: Admin-Only Mutation - Update AI Configuration
// ============================================================================

/**
 * Updates AI configuration for the company
 *
 * Only admins can modify AI settings like model selection and budgets.
 */
export const updateAIConfig = mutation({
  args: {
    preferredModel: v.string(),
    monthlyBudget: v.number(),
    bringOwnKey: v.boolean(),
    customApiKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Require admin role
    const user = await requireAdmin(ctx);

    // Get company
    const company = await ctx.db.get(user.companyId);
    if (!company) {
      throw new Error("Company not found");
    }

    // Update AI configuration
    await ctx.db.patch(user.companyId, {
      aiConfig: {
        preferredModel: args.preferredModel,
        monthlyBudget: args.monthlyBudget,
        bringOwnKey: args.bringOwnKey,
        customApiKey: args.customApiKey,
      },
    });

    // Create audit log for security compliance
    await createAuditLog(
      ctx,
      user,
      "company.ai_config.updated",
      "company",
      user.companyId.toString(),
      {
        before: { aiConfig: company.aiConfig },
        after: {
          aiConfig: {
            preferredModel: args.preferredModel,
            monthlyBudget: args.monthlyBudget,
            bringOwnKey: args.bringOwnKey,
            customApiKey: args.customApiKey ? "***" : undefined,
          },
        },
      },
      {
        source: "admin_settings",
      }
    );

    return { success: true };
  },
});

// ============================================================================
// EXAMPLE 5: Driver Mutation - Update GPS Location
// ============================================================================

/**
 * Updates driver's current GPS location
 *
 * Drivers can only update their own location. The auth module
 * validates this by matching the Clerk user ID.
 */
export const updateGPSCoordinates = mutation({
  args: {
    lat: v.number(),
    lng: v.number(),
    accuracy: v.number(),
    speed: v.optional(v.number()),
    heading: v.optional(v.number()),
    isMockLocation: v.boolean(),
    isVPNDetected: v.boolean(),
    batteryLevel: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // Require driver role
    const user = await requireRole(ctx, ["driver"]);

    // Get driver profile
    const driver = await ctx.runQuery("drivers:getByUserId", {
      userId: user.userId,
    });

    if (!driver) {
      throw new Error("Driver profile not found");
    }

    // Create GPS log entry
    await ctx.db.insert("gps_logs", {
      driverId: driver._id,
      timestamp: Date.now(),
      coordinates: {
        lat: args.lat,
        lng: args.lng,
      },
      accuracy: args.accuracy,
      speed: args.speed,
      heading: args.heading,
      isMockLocation: args.isMockLocation,
      isVPNDetected: args.isVPNDetected,
      batteryLevel: args.batteryLevel,
    });

    // Update driver's current location
    await ctx.db.patch(driver._id, {
      currentLocation: {
        lat: args.lat,
        lng: args.lng,
        timestamp: Date.now(),
        accuracy: args.accuracy,
      },
    });

    // If fraud detected, create exception
    if (args.isMockLocation || args.isVPNDetected) {
      await ctx.db.insert("exceptions", {
        companyId: user.companyId,
        type: args.isMockLocation ? "fraud" : "geofence",
        severity: "high",
        resolved: false,
        relatedEntityType: "driver",
        relatedEntityId: driver._id.toString(),
        detectedByAI: false,
        description: args.isMockLocation
          ? "Mock location detected on driver device"
          : "VPN usage detected while on route",
        createdAt: Date.now(),
      });
    }

    return { success: true };
  },
});

// ============================================================================
// EXAMPLE 6: Cross-Role Query - Get Shipment Details
// ============================================================================

/**
 * Retrieves shipment details with role-based access control
 *
 * - Drivers can only see their assigned shipments
 * - Managers can see any shipment in their company
 * - Admins have full access
 */
export const getShipmentDetails = query({
  args: {
    shipmentId: v.id("shipments"),
  },
  handler: async (ctx, args) => {
    // Use the helper function to validate access
    const shipment = await requireCompanyShipment(ctx, args.shipmentId);

    // If we reach here, the user is authorized to view this shipment
    return {
      shipment,
      // Include related data based on user role
    };
  },
});

// ============================================================================
// EXAMPLE 7: Action - AI-Powered Dispatch Recommendation
// ============================================================================

/**
 * Generates AI dispatch recommendations using Genkit
 *
 * This action demonstrates authorization in server-side actions
 * that call external AI services.
 */
export const generateDispatchRecommendations = action({
  args: {
    shipmentIds: v.array(v.id("shipments")),
  },
  handler: async (ctx, args) => {
    // Require manager role
    const user = await requireRole(ctx, ["manager", "admin"]);

    // Verify all shipments belong to user's company
    for (const shipmentId of args.shipmentIds) {
      const shipment = await ctx.runQuery("shipments:get", {
        id: shipmentId,
      });

      if (!shipment || shipment.companyId !== user.companyId) {
        throw new Error(
          `Shipment ${shipmentId} does not belong to your company`
        );
      }
    }

    // Get active drivers for the company
    const activeDrivers = await ctx.runQuery("drivers:listActive", {
      companyId: user.companyId,
    });

    // Call Genkit flow for AI dispatch recommendations
    // This would integrate with the autoDispatchFlow
    const recommendations = {
      // AI recommendations would go here
      timestamp: Date.now(),
      generatedBy: "AI",
    };

    // Create audit log for AI workflow
    await createAuditLog(
      ctx,
      user,
      "ai.dispatch.recommendations.generated",
      "ai_workflow",
      "autoDispatch",
      undefined,
      {
        shipmentCount: args.shipmentIds.length,
        driverCount: activeDrivers.length,
        model: "gemini-2.0-flash",
      }
    );

    return recommendations;
  },
});

// ============================================================================
// EXAMPLE 8: Error Handling - Graceful Auth Error Responses
// ============================================================================

/**
 * Demonstrates proper error handling for auth errors
 */
export const sensitiveOperation = mutation({
  args: {
    someData: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      // Try to require admin role
      const user = await requireAdmin(ctx);

      // Perform admin-only operation
      return { success: true, data: "Sensitive data" };
    } catch (error) {
      // Handle auth errors gracefully
      if (isAuthError(error)) {
        const authError = error as AuthError;

        // Log the failed attempt
        // Note: We can't create audit logs here because we don't have user context

        return {
          success: false,
          error: {
            code: authError.code,
            message: authError.message,
          },
        };
      }

      // Re-throw non-auth errors
      throw error;
    }
  },
});

// ============================================================================
// EXAMPLE 9: Multi-Tenant Data Scoping - Company Analytics
// ============================================================================

/**
 * Retrieves company-specific analytics
 *
 * Demonstrates how all data is automatically scoped to the user's company
 * for multi-tenant isolation.
 */
export const getCompanyAnalytics = query({
  args: {},
  handler: async (ctx, args) => {
    // Any authenticated user can see their company's analytics
    const user = await requireRole(ctx, ["driver", "manager", "admin"]);

    // Get company stats (automatically scoped to user's company)
    const [
      totalShipments,
      activeDrivers,
      pendingExceptions,
      activeRoutes,
    ] = await Promise.all([
      ctx.db
        .query("shipments")
        .withIndex("by_company", (q) => q.eq("companyId", user.companyId))
        .collect()
        .then((docs) => docs.length),
      ctx.db
        .query("drivers")
        .withIndex("by_status", (q) =>
          q.eq("companyId", user.companyId).eq("status", "active")
        )
        .collect()
        .then((docs) => docs.length),
      ctx.db
        .query("exceptions")
        .withIndex("by_company_resolved", (q) =>
          q.eq("companyId", user.companyId).eq("resolved", false)
        )
        .collect()
        .then((docs) => docs.length),
      ctx.db
        .query("routes")
        .withIndex("by_company", (q) =>
          q.eq("companyId", user.companyId).eq("status", "active")
        )
        .collect()
        .then((docs) => docs.length),
    ]);

    return {
      companyId: user.companyId,
      stats: {
        totalShipments,
        activeDrivers,
        pendingExceptions,
        activeRoutes,
      },
    };
  },
});
