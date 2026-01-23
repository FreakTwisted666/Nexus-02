/**
 * NEXUS AI Cost Tracking - Main Integration Module
 *
 * Provides high-level functions for integrating cost tracking into AI workflows.
 * This is the primary export for the cost_tracking module.
 *
 * @module convex/cost_tracking
 */

import type { Id } from "../_generated/dataModel";
import type { ActionCtx, QueryCtx, MutationCtx } from "../_generated/server";

import { type SubscriptionTier } from "./pricing";
import { calculateAICost, validateTokenCounts, estimateMaxCost } from "./utils";

// Export all submodules
export * from "./pricing";
export * from "./utils";
export * from "./mutations";
export * from "./queries";
export * from "./rateLimiting";
export * from "./budget";
export * from "./types";

/**
 * Validates whether an AI workflow execution is allowed based on budget and rate limit constraints.
 *
 * This function combines both rate limiting and budget checking into a single call.
 * It should be invoked before executing any AI workflow to ensure the company has not
 * exceeded their usage limits or monthly budget.
 *
 * **Rate Limiting:**
 * - Enforces tier-based request quotas (free: 100/day, pro: 1000/day, enterprise: unlimited)
 * - Tracks rolling 24-hour usage window
 * - Blocks execution when rate limit exceeded
 *
 * **Budget Enforcement:**
 * - Checks monthly AI spending budget
 * - Calculates estimated cost for the requested workflow
 * - Blocks execution if budget exceeded
 * - Warns if approaching budget threshold (>80%)
 *
 * **Usage Pattern:**
 * ```typescript
 * // In a Genkit flow or Convex action
 * const check = await checkExecutionAllowed(ctx, {
 *   companyId: user.companyId,
 *   tier: "pro",
 *   flowName: "autoDispatchFlow",
 *   modelName: "gemini-2.0-flash",
 * });
 *
 * if (!check.allowed) {
 *   throw new Error(check.reason);
 * }
 *
 * // Proceed with workflow execution
 * const result = await runMyFlow(input);
 * ```
 *
 * @param ctx - Convex action/query context with runQuery capability
 * @param options.companyId - Company ID to check limits for
 * @param options.tier - Subscription tier (free, pro, enterprise)
 * @param options.flowName - Name of the workflow being executed (e.g., "autoDispatchFlow")
 * @param options.modelName - AI model being used (e.g., "gemini-2.0-flash")
 *
 * **Time complexity:** O(1) (two Convex queries; dominant cost is network/database latency).
 *
 * **Edge cases:**
 * - If rate limiting fails, budget is not evaluated.
 * - `companyId` must be a valid Convex `Id<"companies">` at runtime; invalid IDs will cause the underlying queries to throw.
 * @returns Promise resolving to execution check result containing:
 *   - `allowed`: boolean - Whether execution is permitted
 *   - `reason`: string | undefined - Explanation if not allowed
 *   - `rateLimit`: object - Rate limit status:
 *     - `allowed`: boolean - Whether within rate limits
 *     - `remaining`: number - Requests remaining in current window
 *     - `limit`: number - Total requests allowed for tier
 *   - `budget`: object - Budget status:
 *     - `allowed`: boolean - Whether within budget
 *     - `remaining`: number - Remaining budget in USD
 *     - `percentageUsed`: number - Percentage of budget used (0-100)
 *
 * @throws Error When company ID is invalid
 * @throws Error When tier is not recognized
 *
 * @example
 * ```typescript
 * // In auto-dispatch workflow
 * const check = await checkExecutionAllowed(ctx, {
 *   companyId: "comp_abc123",
 *   tier: "pro",
 *   flowName: "autoDispatchFlow",
 *   modelName: "gemini-2.0-flash",
 * });
 *
 * if (!check.allowed) {
 *   // Handle blocked execution
 *   return {
 *     error: check.reason,
 *     suggestion: "Please upgrade your plan or wait for quota renewal"
 *   };
 * }
 *
 * // Execute workflow
 * const result = await autoDispatchFlow(input);
 * ```
 */
export async function checkExecutionAllowed(
  ctx: {
    runQuery: ActionCtx["runQuery"] | QueryCtx["runQuery"];
  },
  options: {
    companyId: string;
    tier: SubscriptionTier;
    flowName: string;
    modelName: string;
  }
): Promise<{
  allowed: boolean;
  reason?: string;
  rateLimit: { allowed: boolean; remaining: number; limit: number };
  budget: { allowed: boolean; remaining: number; percentageUsed: number };
}> {
  // Check rate limit
  const rateLimit = await ctx.runQuery("cost_tracking:checkRateLimit", {
    companyId: options.companyId as Id<"companies">,
    tier: options.tier,
  });

  if (!rateLimit.allowed) {
    return {
      allowed: false,
      reason: rateLimit.reason,
      rateLimit: {
        allowed: false,
        remaining: rateLimit.remaining,
        limit: rateLimit.limit,
      },
      budget: { allowed: true, remaining: 0, percentageUsed: 0 },
    };
  }

  // Check budget with estimated max cost
  const estimatedCost = estimateMaxCost(options.flowName, options.modelName);

  const budget = await ctx.runQuery("cost_tracking:checkBudget", {
    companyId: options.companyId as Id<"companies">,
    estimatedCost,
  });

  if (!budget.allowed) {
    return {
      allowed: false,
      reason: budget.reason,
      rateLimit: {
        allowed: true,
        remaining: rateLimit.remaining,
        limit: rateLimit.limit,
      },
      budget: {
        allowed: false,
        remaining: budget.remaining,
        percentageUsed: budget.percentageUsed,
      },
    };
  }

  return {
    allowed: true,
    rateLimit: {
      allowed: true,
      remaining: rateLimit.remaining,
      limit: rateLimit.limit,
    },
    budget: {
      allowed: true,
      remaining: budget.remaining,
      percentageUsed: budget.percentageUsed,
    },
  };
}

/**
 * Log workflow execution with automatic cost calculation
 *
 * Convenience function for logging workflow runs after execution.
 * Automatically calculates cost from token counts.
 *
 * @param ctx - Convex action context
 * @param params - Workflow execution parameters
 * @returns ID of the created workflow run entry
 *
 * @example
 * ```typescript
 * // After workflow execution
 * const workflowRunId = await logWorkflowExecution(ctx, {
 *   companyId: user.companyId,
 *   flowName: "autoDispatchFlow",
 *   model: "gemini-2.0-flash",
 *   input: shipments,
 *   output: recommendations,
 *   inputTokens: 1500,
 *   outputTokens: 800,
 *   latencyMs: Date.now() - startTime,
 *   status: "success",
 *   traceId: flowContext.traceId,
 *   triggeredBy: user.userId,
 * });
 * ```
 */
export async function logWorkflowExecution(
  ctx: {
    runMutation: ActionCtx["runMutation"] | MutationCtx["runMutation"];
  },
  params: {
    companyId: string;
    flowName: string;
    model: string;
    input: unknown;
    output: unknown;
    inputTokens: number;
    outputTokens: number;
    latencyMs: number;
    status: "success" | "error";
    traceId?: string;
    triggeredBy?: string;
    errorMessage?: string;
  }
): Promise<string> {
  // Validate token counts
  validateTokenCounts(params.inputTokens, params.outputTokens);

  // Calculate cost
  const costBreakdown = calculateAICost(
    params.model,
    params.inputTokens,
    params.outputTokens
  );

  // Create workflow run entry
  const workflowRunId = await ctx.runMutation("cost_tracking:createWorkflowRun", {
    companyId: params.companyId as Id<"companies">,
    flowName: params.flowName,
    input: params.input,
    output: params.output,
    model: params.model,
    tokensUsed: {
      input: params.inputTokens,
      output: params.outputTokens,
      total: params.inputTokens + params.outputTokens,
    },
    costUSD: costBreakdown.totalCost,
    latencyMs: params.latencyMs,
    status: params.status,
    traceId: params.traceId,
    triggeredBy: params.triggeredBy,
    errorMessage: params.errorMessage,
  });

  return workflowRunId;
}

/**
 * Get comprehensive cost dashboard data
 *
 * Returns all cost-related data for a company in a single call.
 * Useful for admin dashboards and cost monitoring.
 *
 * @param ctx - Convex query context
 * @param companyId - Company ID
 * @returns Complete cost dashboard data
 */
export async function getCostDashboard(
  ctx: {
    runQuery: ActionCtx["runQuery"] | QueryCtx["runQuery"];
  },
  companyId: string
): Promise<{
  summary: unknown;
  budgetStatus: unknown;
  rateLimitStats: unknown;
  recentRuns: unknown[];
  projection: unknown;
}> {
  const [summary, budgetStatus, rateLimitStats, recentRuns, projection] =
    await Promise.all([
      ctx.runQuery("cost_tracking:getCostSummary", { companyId: companyId as Id<"companies"> }),
      ctx.runQuery("cost_tracking:getBudgetStatus", { companyId: companyId as Id<"companies"> }),
      ctx.runQuery("cost_tracking:getRateLimitStats", {
        companyId: companyId as Id<"companies">,
        tier: "pro", // TODO: Get from company profile
      }),
      ctx.runQuery("cost_tracking:getRecentRuns", {
        companyId: companyId as Id<"companies">,
        limit: 10,
      }),
      ctx.runQuery("cost_tracking:getBudgetProjection", { companyId: companyId as Id<"companies"> }),
    ]);

  return {
    summary,
    budgetStatus,
    rateLimitStats,
    recentRuns,
    projection,
  };
}
