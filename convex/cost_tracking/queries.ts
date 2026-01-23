/**
 * NEXUS AI Cost Tracking - Queries
 *
 * Convex queries for retrieving cost summaries, rate limits, and budget status.
 * These functions handle all read operations related to cost tracking.
 *
 * @module convex/cost_tracking/queries
 */

import { v } from "convex/values";

import { query } from "../_generated/server";

import { getMonthlyPeriod, getDailyPeriod } from "./utils";

/**
 * Get comprehensive cost summary for a company
 *
 * Returns monthly and daily cost breakdowns by flow type, model usage,
 * and remaining budget information.
 *
 * @param companyId - Company ID
 * @returns Comprehensive cost summary
 *
 * @example
 * ```typescript
 * const summary = await ctx.runQuery("cost_tracking:getCostSummary", {
 *   companyId: user.companyId,
 * });
 * console.log(`Monthly spend: $${summary.monthly.totalCostUSD}`);
 * console.log(`Remaining budget: $${summary.budget.remaining}`);
 * ```
 */
export const getCostSummary = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const { start: monthStart, end: monthEnd } = getMonthlyPeriod();
    const { start: dayStart, end: dayEnd } = getDailyPeriod();

    // Get all workflow runs for the company
    const allRuns = await ctx.db
      .query("ai_workflow_runs")
      .withIndex("by_company", (q) =>
        q.eq("companyId", args.companyId).gte("timestamp", monthStart)
      )
      .collect();

    // Filter by month and day
    const monthlyRuns = allRuns.filter((run) => run.timestamp >= monthStart);
    const dailyRuns = allRuns.filter((run) => run.timestamp >= dayStart);

    // Calculate monthly totals
    const monthlyTotalCost = monthlyRuns.reduce((sum, run) => sum + run.costUSD, 0);
    const monthlyTotalTokens = monthlyRuns.reduce(
      (sum, run) => sum + run.tokensUsed.total,
      0
    );
    const monthlyRequests = monthlyRuns.length;

    // Calculate daily totals
    const dailyTotalCost = dailyRuns.reduce((sum, run) => sum + run.costUSD, 0);
    const dailyTotalTokens = dailyRuns.reduce(
      (sum, run) => sum + run.tokensUsed.total,
      0
    );
    const dailyRequests = dailyRuns.length;

    // Break down by flow type (monthly)
    const costsByFlow: Record<string, { count: number; cost: number; tokens: number }> = {};
    for (const run of monthlyRuns) {
      if (!costsByFlow[run.flowName]) {
        costsByFlow[run.flowName] = { count: 0, cost: 0, tokens: 0 };
      }
      costsByFlow[run.flowName].count++;
      costsByFlow[run.flowName].cost += run.costUSD;
      costsByFlow[run.flowName].tokens += run.tokensUsed.total;
    }

    // Break down by model (monthly)
    const costsByModel: Record<string, { count: number; cost: number; tokens: number }> = {};
    for (const run of monthlyRuns) {
      if (!costsByModel[run.model]) {
        costsByModel[run.model] = { count: 0, cost: 0, tokens: 0 };
      }
      costsByModel[run.model].count++;
      costsByModel[run.model].cost += run.costUSD;
      costsByModel[run.model].tokens += run.tokensUsed.total;
    }

    // Get company budget
    const company = await ctx.db.get(args.companyId);
    const monthlyBudget = company?.aiConfig?.monthlyBudget || 0;

    return {
      monthly: {
        totalCostUSD: Number(monthlyTotalCost.toFixed(6)),
        totalTokens: monthlyTotalTokens,
        requestCount: monthlyRequests,
        avgCostPerRequest: monthlyRequests > 0
          ? Number((monthlyTotalCost / monthlyRequests).toFixed(6))
          : 0,
        avgTokensPerRequest: monthlyRequests > 0
          ? Math.round(monthlyTotalTokens / monthlyRequests)
          : 0,
        costsByFlow,
        costsByModel,
      },
      daily: {
        totalCostUSD: Number(dailyTotalCost.toFixed(6)),
        totalTokens: dailyTotalTokens,
        requestCount: dailyRequests,
        avgCostPerRequest: dailyRequests > 0
          ? Number((dailyTotalCost / dailyRequests).toFixed(6))
          : 0,
      },
      budget: {
        monthlyBudget: Number(monthlyBudget.toFixed(2)),
        spent: Number(monthlyTotalCost.toFixed(2)),
        remaining: Number(Math.max(0, monthlyBudget - monthlyTotalCost).toFixed(2)),
        percentageUsed: monthlyBudget > 0
          ? Number(((monthlyTotalCost / monthlyBudget) * 100).toFixed(2))
          : 0 as number,
      },
      period: {
        monthStart,
        monthEnd,
        dayStart,
        dayEnd,
      },
    };
  },
});

/**
 * Get cost breakdown by flow type for a company
 *
 * Returns detailed cost metrics grouped by flow name for the current month.
 *
 * @param companyId - Company ID
 * @returns Cost breakdown by flow type
 */
export const getCostByFlow = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const { start: monthStart } = getMonthlyPeriod();

    const runs = await ctx.db
      .query("ai_workflow_runs")
      .withIndex("by_company", (q) =>
        q.eq("companyId", args.companyId).gte("timestamp", monthStart)
      )
      .collect();

    const byFlow: Record<string, {
      requestCount: number;
      totalCostUSD: number;
      totalTokens: number;
      avgLatencyMs: number;
      successRate: number;
      avgInputTokens: number;
      avgOutputTokens: number;
    }> = {};

    for (const run of runs) {
      if (!byFlow[run.flowName]) {
        const flowRuns = runs.filter((r) => r.flowName === run.flowName);
        const successCount = flowRuns.filter((r) => r.status === "success").length;
        const totalLatency = flowRuns.reduce((sum, r) => sum + r.latencyMs, 0);
        const totalInput = flowRuns.reduce((sum, r) => sum + r.tokensUsed.input, 0);
        const totalOutput = flowRuns.reduce((sum, r) => sum + r.tokensUsed.output, 0);

        byFlow[run.flowName] = {
          requestCount: flowRuns.length,
          totalCostUSD: 0,
          totalTokens: 0,
          avgLatencyMs: Math.round(totalLatency / flowRuns.length),
          successRate: (successCount / flowRuns.length) * 100,
          avgInputTokens: Math.round(totalInput / flowRuns.length),
          avgOutputTokens: Math.round(totalOutput / flowRuns.length),
        };
      }

      byFlow[run.flowName].totalCostUSD += run.costUSD;
      byFlow[run.flowName].totalTokens += run.tokensUsed.total;
    }

    // Format costs
    for (const flow of Object.values(byFlow)) {
      flow.totalCostUSD = Number(flow.totalCostUSD.toFixed(6));
    }

    return {
      period: { monthStart },
      costsByFlow: byFlow,
    };
  },
});

/**
 * Get monthly cost trend for a company
 *
 * Returns daily cost breakdown for the current month to visualize spending trends.
 *
 * @param companyId - Company ID
 * @returns Daily cost breakdown for the month
 */
export const getMonthlyCost = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const { start: monthStart, end: monthEnd } = getMonthlyPeriod();

    const runs = await ctx.db
      .query("ai_workflow_runs")
      .withIndex("by_company", (q) =>
        q.eq("companyId", args.companyId).gte("timestamp", monthStart)
      )
      .collect();

    // Group by day
    const dailyCosts: Record<string, { date: string; cost: number; requests: number }> = {};

    for (const run of runs) {
      const date = new Date(run.timestamp);
      const dateKey = date.toISOString().split("T")[0]; // YYYY-MM-DD

      if (!dailyCosts[dateKey]) {
        dailyCosts[dateKey] = {
          date: dateKey,
          cost: 0,
          requests: 0,
        };
      }

      dailyCosts[dateKey].cost += run.costUSD;
      dailyCosts[dateKey].requests++;
    }

    // Convert to array and format
    const trend = Object.values(dailyCosts)
      .map((day) => ({
        ...day,
        cost: Number(day.cost.toFixed(6)),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      period: { monthStart, monthEnd },
      dailyTrend: trend,
      totalCost: Number(trend.reduce((sum, day) => sum + day.cost, 0).toFixed(6)),
      totalRequests: trend.reduce((sum, day) => sum + day.requests, 0),
    };
  },
});

/**
 * Get recent workflow runs for a company
 *
 * Returns the most recent workflow executions with pagination support.
 *
 * @param companyId - Company ID
 * @param limit - Maximum number of runs to return (default: 50)
 * @param flowName - Optional flow name filter
 * @returns Recent workflow runs
 */
export const getRecentRuns = query({
  args: {
    companyId: v.id("companies"),
    limit: v.optional(v.number()),
    flowName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50;

    const runsQuery = ctx.db
      .query("ai_workflow_runs")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .order("desc");

    const runs = await runsQuery.take(limit);

    // Filter by flow name if specified
    const filtered = args.flowName
      ? runs.filter((run) => run.flowName === args.flowName)
      : runs;

    // Return only essential fields to reduce payload size
    return filtered.map((run) => ({
      _id: run._id,
      flowName: run.flowName,
      model: run.model,
      tokensUsed: run.tokensUsed,
      costUSD: run.costUSD,
      latencyMs: run.latencyMs,
      status: run.status,
      traceId: run.traceId,
      triggeredBy: run.triggeredBy,
      timestamp: run.timestamp,
    }));
  },
});

/**
 * Get budget status for a company
 *
 * Returns current budget usage with alert thresholds.
 *
 * @param companyId - Company ID
 * @returns Budget status with alerts
 */
export const getBudgetStatus = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const { start: monthStart } = getMonthlyPeriod();

    // Get company to find budget
    const company = await ctx.db.get(args.companyId);
    const monthlyBudget = company?.aiConfig?.monthlyBudget || 0;

    // Get monthly spend
    const runs = await ctx.db
      .query("ai_workflow_runs")
      .withIndex("by_company", (q) =>
        q.eq("companyId", args.companyId).gte("timestamp", monthStart)
      )
      .collect();

    const totalSpent = runs.reduce((sum, run) => sum + run.costUSD, 0);
    const percentageUsed: number = monthlyBudget > 0
      ? (totalSpent / monthlyBudget) * 100
      : 0;

    // Determine alert level
    let alertLevel: "none" | "warning" | "critical" | "exceeded" = "none";
    if (percentageUsed >= 100) {
      alertLevel = "exceeded";
    } else if (percentageUsed >= 95) {
      alertLevel = "critical";
    } else if (percentageUsed >= 80) {
      alertLevel = "warning";
    }

    return {
      monthlyBudget: Number(monthlyBudget.toFixed(2)),
      spent: Number(totalSpent.toFixed(2)),
      remaining: Number(Math.max(0, monthlyBudget - totalSpent).toFixed(2)),
      percentageUsed: Number(percentageUsed.toFixed(2)),
      alertLevel,
      requestCount: runs.length,
      period: { monthStart },
    };
  },
});
