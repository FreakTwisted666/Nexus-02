/**
 * NEXUS Admin Module - User Management
 *
 * Administrative functions for managing users and audit logs.
 * Provides comprehensive tracking of all user actions for compliance
 * and security monitoring.
 *
 * @module convex/admin/users
 */

import { v } from 'convex/values';

import { query } from '../_generated/server';

// ===== AUDIT LOGS =====

/**
 * Query: Fetch paginated audit logs
 *
 * Retrieves audit logs with filtering and pagination support.
 * Sorted by timestamp DESC (newest first).
 *
 * @param companyId - Company ID
 * @param filters - Optional filters (userId, action, date range)
 * @param pagination - Pagination settings (pageNum, pageSize)
 * @returns Paginated audit logs with metadata
 *
 * @example
 * ```typescript
 * const logs = await ctx.runQuery("admin:getAuditLogs", {
 *   companyId: "comp_abc123",
 *   filters: {
 *     action: "api_key_rotated",
 *     startDate: 1704067200000, // Jan 1, 2024
 *     endDate: 1706745600000,   // Jan 31, 2024
 *   },
 *   pagination: {
 *     pageNum: 1,
 *     pageSize: 50,
 *   },
 * });
 * ```
 */
export const getAuditLogs = query({
  args: {
    companyId: v.id('companies'),
    filters: v.optional(
      v.object({
        userId: v.optional(v.string()),
        action: v.optional(v.string()),
        startDate: v.optional(v.number()),
        endDate: v.optional(v.number()),
      })
    ),
    pagination: v.optional(
      v.object({
        pageNum: v.number(),
        pageSize: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const pageNum = args.pagination?.pageNum ?? 1;
    const pageSize = args.pagination?.pageSize ?? 50;
    const skip = (pageNum - 1) * pageSize;

    // Build the base query
    const logsQuery = ctx.db
      .query('audit_logs')
      .withIndex('by_company_time', (q) => q.eq('companyId', args.companyId))
      .order('desc');

    // Fetch all logs for the company (we need to filter client-side for complex filters)
    const allLogs = await logsQuery.collect();

    // Apply filters
    let filteredLogs = allLogs;

    if (args.filters?.userId) {
      filteredLogs = filteredLogs.filter((log) => log.userId === args.filters?.userId);
    }

    if (args.filters?.action) {
      filteredLogs = filteredLogs.filter((log) => log.action === args.filters?.action);
    }

    if (args.filters?.startDate) {
      filteredLogs = filteredLogs.filter((log) => log.timestamp >= args.filters!.startDate!);
    }

    if (args.filters?.endDate) {
      filteredLogs = filteredLogs.filter((log) => log.timestamp <= args.filters!.endDate!);
    }

    // Get total count before pagination
    const totalCount = filteredLogs.length;

    // Apply pagination
    const paginatedLogs = filteredLogs.slice(skip, skip + pageSize);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / pageSize);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    return {
      logs: paginatedLogs,
      pagination: {
        pageNum,
        pageSize,
        totalCount,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    };
  },
});

/**
 * Get audit log summary statistics
 *
 * Returns aggregated audit log statistics for dashboard display.
 *
 * @param companyId - Company ID
 * @param days - Number of days to look back (default: 30)
 * @returns Audit log statistics
 *
 * @example
 * ```typescript
 * const stats = await ctx.runQuery("admin:getAuditLogStats", {
 *   companyId: "comp_abc123",
 *   days: 30,
 * });
 * console.log(`Total actions: ${stats.totalActions}`);
 * console.log(`Most active user: ${stats.topUsers[0].userId}`);
 * ```
 */
export const getAuditLogStats = query({
  args: {
    companyId: v.id('companies'),
    days: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const days = args.days ?? 30;
    const cutoffTime = Date.now() - days * 24 * 60 * 60 * 1000;

    const logs = await ctx.db
      .query('audit_logs')
      .withIndex('by_company_time', (q) =>
        q.eq('companyId', args.companyId).gte('timestamp', cutoffTime)
      )
      .collect();

    // Count by action type
    const actionsByType: Record<string, number> = {};
    for (const log of logs) {
      actionsByType[log.action] = (actionsByType[log.action] || 0) + 1;
    }

    // Count by user
    const actionsByUser: Record<string, number> = {};
    for (const log of logs) {
      actionsByUser[log.userId] = (actionsByUser[log.userId] || 0) + 1;
    }

    // Get top users
    const topUsers = Object.entries(actionsByUser)
      .map(([userId, count]) => ({ userId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Get top actions
    const topActions = Object.entries(actionsByType)
      .map(([action, count]) => ({ action, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalActions: logs.length,
      uniqueUsers: Object.keys(actionsByUser).length,
      uniqueActions: Object.keys(actionsByType).length,
      topUsers,
      topActions,
      period: {
        days,
        cutoffTime,
      },
    };
  },
});
