/**
 * Vehicle Queries
 *
 * Queries for retrieving vehicle data from the vehicles table.
 *
 * @module vehicles/queries
 */

import { v } from 'convex/values';

import { query } from '../_generated/server';

/**
 * Retrieves a vehicle by ID
 *
 * @param id - Vehicle ID
 * @returns Vehicle object or null
 */
export const get = query({
  args: {
    id: v.id('vehicles'),
  },
  handler: async (ctx, { id }) => {
    const vehicle = await ctx.db.get(id);
    return vehicle;
  },
});

/**
 * Retrieves vehicles by company ID
 *
 * @param companyId - Company ID
 * @returns Array of vehicles
 */
export const listByCompany = query({
  args: {
    companyId: v.string(),
  },
  handler: async (ctx, { companyId }) => {
    const vehicles = await ctx.db
      .query('vehicles')
      .withIndex('by_company', q => q.eq('companyId', companyId))
      .collect();

    return vehicles;
  },
});

/**
 * Retrieves vehicles by status
 *
 * @param companyId - Company ID
 * @param status - Vehicle status
 * @returns Array of vehicles
 */
export const listByStatus = query({
  args: {
    companyId: v.string(),
    status: v.string(),
  },
  handler: async (ctx, { companyId, status }) => {
    const vehicles = await ctx.db
      .query('vehicles')
      .withIndex('by_company', q => q.eq('companyId', companyId))
      .filter(q => q.eq(q.field('status'), status))
      .collect();

    return vehicles;
  },
});

/**
 * Retrieves maintenance history for a vehicle
 *
 * This is a placeholder that would be expanded with a proper maintenance_logs table
 * For now, it returns basic vehicle data that includes maintenance info
 *
 * @param vehicleId - Vehicle ID
 * @param limit - Maximum number of records to return
 * @returns Maintenance history array
 */
export const getMaintenanceHistory = query({
  args: {
    vehicleId: v.id('vehicles'),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { vehicleId, limit = 10 }) => {
    const vehicle = await ctx.db.get(vehicleId);

    if (!vehicle) {
      return [];
    }

    // Return maintenance history from vehicle document
    // In production, this would query a dedicated maintenance_logs table
    const maintenanceHistory = vehicle.maintenanceHistory || [];

    return maintenanceHistory.slice(0, limit);
  },
});

/**
 * Retrieves vehicles due for maintenance
 *
 * @param companyId - Company ID
 * @param daysThreshold - Days since last service threshold
 * @returns Array of vehicles due for maintenance
 */
export const listDueForMaintenance = query({
  args: {
    companyId: v.string(),
    daysThreshold: v.optional(v.number()),
  },
  handler: async (ctx, { companyId, daysThreshold = 90 }) => {
    const thresholdTime = Date.now() - daysThreshold * 24 * 60 * 60 * 1000;

    const vehicles = await ctx.db
      .query('vehicles')
      .withIndex('by_company', q => q.eq('companyId', companyId))
      .filter(q => {
        // Filter vehicles that haven't been serviced in the threshold period
        return q.lt(
          q.field('lastServiceDate') || 0,
          thresholdTime
        );
      })
      .collect();

    return vehicles;
  },
});
