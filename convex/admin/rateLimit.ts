/**
 * NEXUS Admin Module - Rate Limiting
 *
 * Administrative functions for managing rate limits, checking usage
 * vs quotas, and monitoring rate limit compliance.
 *
 * @module convex/admin/rateLimit
 */

import { v } from 'convex/values';

import { query } from '../_generated/server';

// ===== RATE LIMITING =====

/**
 * Check current usage vs rate limits
 *
 * Returns current usage statistics and remaining quota for the company's
 * subscription tier. Includes reset time and percentage used.
 *
 * @param companyId - Company ID
 * @param tier - Subscription tier ("free" | "pro" | "enterprise")
 * @returns Rate limit status
 *
 * @example
 * ```typescript
 * const status = await ctx.runQuery("admin:checkRateLimit", {
 *   companyId: "comp_abc123",
 *   tier: "pro",
 * });
 *
 * if (status.remaining < 10) {
 *   console.warn(`Low quota: ${status.remaining} requests remaining`);
 * }
 * ```
 */
export const checkRateLimit = query({
  args: {
    companyId: v.id('companies'),
    tier: v.string(), // "free" | "pro" | "enterprise"
  },
  handler: async (ctx, args) => {
    // Define rate limits per tier
    const RATE_LIMITS: Record<string, number> = {
      free: 50,
      pro: 200,
      enterprise: 1000,
    };

    const dailyLimit = RATE_LIMITS[args.tier] ?? RATE_LIMITS.free;

    // Calculate today's time bounds
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startOfToday = today.getTime();

    const endOfToday = new Date(today);
    endOfToday.setHours(23, 59, 59, 999);
    const endOfDayTimestamp = endOfToday.getTime();

    // Get today's workflow runs
    const runs = await ctx.db
      .query('ai_workflow_runs')
      .withIndex('by_company', (q) =>
        q.eq('companyId', args.companyId).gte('timestamp', startOfToday)
      )
      .collect();

    const todayUsage = runs.length;
    const remaining = Math.max(0, dailyLimit - todayUsage);
    const percentageUsed =
      dailyLimit > 0 ? Number(((todayUsage / dailyLimit) * 100).toFixed(2)) : 100;

    // Calculate time until reset
    const now = Date.now();
    const timeUntilReset = Math.max(0, endOfDayTimestamp - now);
    const hoursUntilReset = Math.floor(timeUntilReset / (60 * 60 * 1000));
    const minutesUntilReset = Math.floor((timeUntilReset % (60 * 60 * 1000)) / (60 * 1000));

    return {
      tier: args.tier,
      dailyLimit,
      used: todayUsage,
      remaining,
      percentageUsed,
      resetTime: endOfDayTimestamp,
      timeUntilReset: {
        totalMs: timeUntilReset,
        hours: hoursUntilReset,
        minutes: minutesUntilReset,
      },
      isExceeded: todayUsage >= dailyLimit,
      warningThreshold: dailyLimit * 0.8, // 80% warning
      isNearLimit: todayUsage >= dailyLimit * 0.8,
    };
  },
});

/**
 * Get rate limit usage history
 *
 * Returns daily rate limit usage for the last 30 days to visualize trends.
 *
 * @param companyId - Company ID
 * @param tier - Subscription tier
 * @param days - Number of days to look back (default: 30)
 * @returns Daily usage history
 *
 * @example
 * ```typescript
 * const history = await ctx.runQuery("admin:getRateLimitHistory", {
 *   companyId: "comp_abc123",
 *   tier: "pro",
 *   days: 30,
 * });
 *
 * history.dailyUsage.forEach(day => {
 *   console.log(`${day.date}: ${day.usage}/${day.limit} requests`);
 * });
 * ```
 */
export const getRateLimitHistory = query({
  args: {
    companyId: v.id('companies'),
    tier: v.string(),
    days: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const days = args.days ?? 30;
    const RATE_LIMITS: Record<string, number> = {
      free: 50,
      pro: 200,
      enterprise: 1000,
    };
    const dailyLimit = RATE_LIMITS[args.tier] ?? RATE_LIMITS.free;

    const now = Date.now();
    const startTime = now - days * 24 * 60 * 60 * 1000;

    // Get workflow runs for the period
    const runs = await ctx.db
      .query('ai_workflow_runs')
      .withIndex('by_company', (q) =>
        q.eq('companyId', args.companyId).gte('timestamp', startTime)
      )
      .collect();

    // Group by day
    const dailyUsage: Record<string, number> = {};
    for (const run of runs) {
      const date = new Date(run.timestamp);
      const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
      dailyUsage[dateKey] = (dailyUsage[dateKey] || 0) + 1;
    }

    // Create array of daily usage
    const usageHistory: Array<{
      date: string;
      usage: number;
      limit: number;
      percentageUsed: number;
      exceeded: boolean;
    }> = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const dateKey = date.toISOString().split('T')[0];
      const usage = dailyUsage[dateKey] || 0;

      usageHistory.push({
        date: dateKey,
        usage,
        limit: dailyLimit,
        percentageUsed: Number(((usage / dailyLimit) * 100).toFixed(2)),
        exceeded: usage >= dailyLimit,
      });
    }

    // Calculate statistics
    const totalUsage = Object.values(dailyUsage).reduce((sum, val) => sum + val, 0);
    const daysWithUsage = Object.keys(dailyUsage).length;
    const avgDailyUsage = daysWithUsage > 0 ? Math.round(totalUsage / daysWithUsage) : 0;
    const maxDailyUsage = Math.max(...Object.values(dailyUsage), 0);
    const daysExceeded = usageHistory.filter((day) => day.exceeded).length;

    return {
      tier: args.tier,
      dailyLimit,
      period: {
        days,
        startTime,
        endTime: now,
      },
      dailyUsage: usageHistory,
      statistics: {
        totalUsage,
        avgDailyUsage,
        maxDailyUsage,
        daysWithUsage,
        daysExceeded,
        exceedRate: days > 0 ? Number(((daysExceeded / days) * 100).toFixed(2)) : 0,
      },
    };
  },
});
