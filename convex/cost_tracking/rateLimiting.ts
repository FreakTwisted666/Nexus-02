/**
 * NEXUS AI Rate Limiting
 *
 * Enforces per-company rate limits based on subscription tier.
 * Blocks execution when daily limits are exceeded.
 *
 * @module convex/cost_tracking/rateLimiting
 */

import { v } from "convex/values";

import { query } from "../_generated/server";

import { RATE_LIMIT_TIERS, type SubscriptionTier } from "./pricing";
import { getDailyPeriod } from "./utils";

/**
 * Rate limit check result
 */
export interface RateLimitCheck {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetTime: number;
  reason?: string;
}

/**
 * Check rate limit for a company
 *
 * Determines if a company has remaining AI request quota for the current day.
 * Returns remaining quota and whether the request should be allowed.
 *
 * @param companyId - Company ID to check
 * @param tier - Subscription tier (free, pro, enterprise)
 * @returns Rate limit status
 *
 * @example
 * ```typescript
 * const limit = await ctx.runQuery("cost_tracking:checkRateLimit", {
 *   companyId: user.companyId,
 *   tier: "pro",
 * });
 *
 * if (!limit.allowed) {
 *   throw new Error(`Rate limit exceeded. Resets at ${new Date(limit.resetTime)}`);
 * }
 * ```
 */
export const checkRateLimit = query({
  args: {
    companyId: v.id("companies"),
    tier: v.string(), // "free" | "pro" | "enterprise"
  },
  handler: async (ctx, args): Promise<RateLimitCheck> => {
    const tier = args.tier as SubscriptionTier;
    const dailyLimit = RATE_LIMIT_TIERS[tier] || RATE_LIMIT_TIERS.free;

    // Get the current day's workflow runs
    const { start: dayStart, end: dayEnd } = getDailyPeriod();

    const runs = await ctx.db
      .query("ai_workflow_runs")
      .withIndex("by_company", (q) =>
        q.eq("companyId", args.companyId).gte("timestamp", dayStart)
      )
      .collect();

    // Filter runs within the current day
    const todayRuns = runs.filter((run) => run.timestamp >= dayStart && run.timestamp <= dayEnd);

    const requestCount = todayRuns.length;
    const remaining = Math.max(0, dailyLimit - requestCount);

    return {
      allowed: remaining > 0,
      remaining,
      limit: dailyLimit,
      resetTime: dayEnd,
      reason: remaining === 0
        ? `Daily ${tier} tier rate limit (${dailyLimit} requests) exceeded. Resets at ${new Date(dayEnd).toISOString()}`
        : undefined,
    };
  },
});

/**
 * Get rate limit usage statistics
 *
 * Returns detailed rate limit usage including current usage and historical trends.
 *
 * @param companyId - Company ID
 * @param tier - Subscription tier
 * @returns Rate limit statistics
 */
export const getRateLimitStats = query({
  args: {
    companyId: v.id("companies"),
    tier: v.string(),
  },
  handler: async (ctx, args) => {
    const tier = args.tier as SubscriptionTier;
    const dailyLimit = RATE_LIMIT_TIERS[tier] || RATE_LIMIT_TIERS.free;

    // Get last 7 days of data for trend analysis
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    const runs = await ctx.db
      .query("ai_workflow_runs")
      .withIndex("by_company", (q) =>
        q.eq("companyId", args.companyId).gte("timestamp", sevenDaysAgo)
      )
      .collect();

    // Group by day
    const dailyUsage: Record<string, number> = {};
    for (const run of runs) {
      const date = new Date(run.timestamp);
      const dateKey = date.toISOString().split("T")[0];
      dailyUsage[dateKey] = (dailyUsage[dateKey] || 0) + 1;
    }

    // Get today's usage
    const { start: dayStart } = getDailyPeriod();
    const todayRuns = runs.filter((run) => run.timestamp >= dayStart);
    const todayUsage = todayRuns.length;

    // Calculate average daily usage
    const daysWithData = Object.keys(dailyUsage).length;
    const avgDailyUsage = daysWithData > 0
      ? Math.round(runs.length / daysWithData)
      : 0;

    return {
      tier,
      dailyLimit,
      today: {
        usage: todayUsage,
        remaining: Math.max(0, dailyLimit - todayUsage),
        percentageUsed: Number(((todayUsage / dailyLimit) * 100).toFixed(2)),
      },
      weekly: {
        avgDailyUsage,
        totalRequests: runs.length,
        daysWithData,
        dailyBreakdown: dailyUsage,
      },
      resetTime: new Date(
        new Date().setHours(23, 59, 59, 999)
      ).getTime(),
    };
  },
});
