/**
 * NEXUS Admin Module - Analytics & Metrics
 *
 * Administrative functions for cost/usage metrics, rate limiting,
 * and analytics aggregation. These functions provide insights into
 * AI usage patterns and system performance.
 *
 * @module convex/admin/analytics
 */

import { v } from 'convex/values';

import { query } from '../_generated/server';

// ===== COST/USAGE METRICS =====

/**
 * Get aggregated cost/usage metrics for a company
 *
 * Returns comprehensive AI usage metrics grouped by flow name and model.
 * Supports different time ranges: today, week, month, custom.
 *
 * @param companyId - Company ID
 * @param timeRange - Time range preset ("today" | "week" | "month" | "custom")
 * @param customStart - Custom start timestamp (required if timeRange="custom")
 * @param customEnd - Custom end timestamp (required if timeRange="custom")
 * @returns Aggregated cost and usage metrics
 *
 * @example
 * ```typescript
 * const metrics = await ctx.runQuery("admin:getUsageMetrics", {
 *   companyId: "comp_abc123",
 *   timeRange: "month",
 * });
 *
 * console.log(`Total tokens: ${metrics.totalTokens}`);
 * console.log(`Total cost: $${metrics.totalCostUSD}`);
 * console.log(`Top flow: ${metrics.flowBreakdown[0].flowName}`);
 * ```
 */
export const getUsageMetrics = query({
  args: {
    companyId: v.id('companies'),
    timeRange: v.optional(v.string()), // "today" | "week" | "month" | "custom"
    customStart: v.optional(v.number()),
    customEnd: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const timeRange = args.timeRange ?? 'month';

    // Calculate time bounds
    let startTime: number;
    let endTime: number;

    const now = Date.now();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startOfToday = today.getTime();

    switch (timeRange) {
      case 'today':
        startTime = startOfToday;
        endTime = now;
        break;
      case 'week':
        startTime = now - 7 * 24 * 60 * 60 * 1000;
        endTime = now;
        break;
      case 'month':
        // Start of current month
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        startTime = startOfMonth.getTime();
        endTime = now;
        break;
      case 'custom':
        if (!args.customStart || !args.customEnd) {
          throw new Error('customStart and customEnd are required for custom time range');
        }
        startTime = args.customStart;
        endTime = args.customEnd;
        break;
      default:
        // Default to month
        const defaultStartOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        startTime = defaultStartOfMonth.getTime();
        endTime = now;
    }

    // Fetch workflow runs in the time range
    const runs = await ctx.db
      .query('ai_workflow_runs')
      .withIndex('by_company', (q) =>
        q.eq('companyId', args.companyId).gte('timestamp', startTime)
      )
      .collect();

    // Filter by end time
    const filteredRuns = runs.filter((run) => run.timestamp <= endTime);

    // Calculate totals
    let totalTokens = 0;
    let totalCostUSD = 0;
    const totalRequests = filteredRuns.length;
    let totalLatencyMs = 0;

    // Group by flow name
    const flowsByFlowName: Record<
      string,
      {
        count: number;
        tokens: number;
        costUSD: number;
      }
    > = {};

    // Group by model
    const flowsByModel: Record<
      string,
      {
        count: number;
        tokens: number;
        costUSD: number;
      }
    > = {};

    for (const run of filteredRuns) {
      totalTokens += run.tokensUsed.total;
      totalCostUSD += run.costUSD;
      totalLatencyMs += run.latencyMs;

      // Group by flow name
      if (!flowsByFlowName[run.flowName]) {
        flowsByFlowName[run.flowName] = {
          count: 0,
          tokens: 0,
          costUSD: 0,
          avgLatencyMs: 0,
        };
      }
      flowsByFlowName[run.flowName].count++;
      flowsByFlowName[run.flowName].tokens += run.tokensUsed.total;
      flowsByFlowName[run.flowName].costUSD += run.costUSD;

      // Group by model
      if (!flowsByModel[run.model]) {
        flowsByModel[run.model] = {
          count: 0,
          tokens: 0,
          costUSD: 0,
        };
      }
      flowsByModel[run.model].count++;
      flowsByModel[run.model].tokens += run.tokensUsed.total;
      flowsByModel[run.model].costUSD += run.costUSD;
    }

    // Calculate average latency per flow
    const flowBreakdown = Object.entries(flowsByFlowName).map(([flowName, data]) => {
      const flowRuns = filteredRuns.filter((run) => run.flowName === flowName);
      const avgLatency: number =
        flowRuns.length > 0
          ? Math.round(flowRuns.reduce((sum, run) => sum + run.latencyMs, 0) / flowRuns.length)
          : 0;

      return {
        flowName,
        requestCount: data.count,
        totalTokens: data.tokens,
        totalCostUSD: Number(data.costUSD.toFixed(6)),
        avgLatencyMs: avgLatency,
      };
    }).sort((a, b) => b.totalCostUSD - a.totalCostUSD);

    // Calculate model breakdown
    const modelBreakdown = Object.entries(flowsByModel)
      .map(([model, data]) => ({
        model,
        requestCount: data.count,
        totalTokens: data.tokens,
        totalCostUSD: Number(data.costUSD.toFixed(6)),
      }))
      .sort((a, b) => b.totalCostUSD - a.totalCostUSD);

    return {
      timeRange: {
        type: timeRange,
        startTime,
        endTime,
      },
      totalTokens,
      totalCostUSD: Number(totalCostUSD.toFixed(6)),
      totalRequests,
      avgLatencyMs: totalRequests > 0 ? Math.round(totalLatencyMs / totalRequests) : 0,
      flowBreakdown,
      modelBreakdown,
    };
  },
});

/**
 * Get cost comparison between time periods
 *
 * Compares AI usage costs between two time periods for trend analysis.
 *
 * @param companyId - Company ID
 * @param period1Start - First period start timestamp
 * @param period1End - First period end timestamp
 * @param period2Start - Second period start timestamp
 * @param period2End - Second period end timestamp
 * @returns Cost comparison metrics
 *
 * @example
 * ```typescript
 * const comparison = await ctx.runQuery("admin:compareCosts", {
 *   companyId: "comp_abc123",
 *   period1Start: 1704067200000, // Jan 1, 2024
 *   period1End: 1706745600000,   // Jan 31, 2024
 *   period2Start: 1701388800000, // Dec 1, 2023
 *   period2End: 1704067199999,   // Dec 31, 2023
 * });
 *
 * console.log(`Change: ${comparison.percentChange}%`);
 * ```
 */
export const compareCosts = query({
  args: {
    companyId: v.id('companies'),
    period1Start: v.number(),
    period1End: v.number(),
    period2Start: v.number(),
    period2End: v.number(),
  },
  handler: async (ctx, args) => {
    // Fetch runs for both periods
    const runs1 = await ctx.db
      .query('ai_workflow_runs')
      .withIndex('by_company', (q) =>
        q.eq('companyId', args.companyId).gte('timestamp', args.period1Start)
      )
      .collect();

    const runsInPeriod1 = runs1.filter((run) => run.timestamp <= args.period1End);

    const runs2 = await ctx.db
      .query('ai_workflow_runs')
      .withIndex('by_company', (q) =>
        q.eq('companyId', args.companyId).gte('timestamp', args.period2Start)
      )
      .collect();

    const runsInPeriod2 = runs2.filter((run) => run.timestamp <= args.period2End);

    // Calculate totals for period 1
    const period1Cost = runsInPeriod1.reduce((sum, run) => sum + run.costUSD, 0);
    const period1Tokens = runsInPeriod1.reduce((sum, run) => sum + run.tokensUsed.total, 0);
    const period1Requests = runsInPeriod1.length;

    // Calculate totals for period 2
    const period2Cost = runsInPeriod2.reduce((sum, run) => sum + run.costUSD, 0);
    const period2Tokens = runsInPeriod2.reduce((sum, run) => sum + run.tokensUsed.total, 0);
    const period2Requests = runsInPeriod2.length;

    // Calculate percentage change
    const costChange: number = period2Cost !== 0
      ? ((period1Cost - period2Cost) / period2Cost) * 100
      : 0;
    const tokenChange: number = period2Tokens !== 0
      ? ((period1Tokens - period2Tokens) / period2Tokens) * 100
      : 0;
    const requestChange: number = period2Requests !== 0
      ? ((period1Requests - period2Requests) / period2Requests) * 100
      : 0;

    return {
      period1: {
        start: args.period1Start,
        end: args.period1End,
        totalCostUSD: Number(period1Cost.toFixed(6)),
        totalTokens: period1Tokens,
        totalRequests: period1Requests,
      },
      period2: {
        start: args.period2Start,
        end: args.period2End,
        totalCostUSD: Number(period2Cost.toFixed(6)),
        totalTokens: period2Tokens,
        totalRequests: period2Requests,
      },
      comparison: {
        costChange: Number(costChange.toFixed(2)),
        tokenChange: Number(tokenChange.toFixed(2)),
        requestChange: Number(requestChange.toFixed(2)),
      },
    };
  },
});
