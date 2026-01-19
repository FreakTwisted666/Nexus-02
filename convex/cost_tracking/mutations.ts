/**
 * NEXUS AI Cost Tracking - Mutations
 *
 * Convex mutations for logging AI workflow runs and updating budgets.
 * These functions handle all write operations related to cost tracking.
 *
 * @module convex/cost_tracking/mutations
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";

/**
 * Create a workflow run log entry
 *
 * Logs the execution of an AI workflow including token usage, cost,
 * latency, and status. This is called after every Genkit flow execution.
 *
 * @param companyId - Company ID
 * @param flowName - Name of the flow (e.g., "autoDispatchFlow")
 * @param input - Input data passed to the flow
 * @param output - Output data returned from the flow
 * @param model - AI model used (e.g., "gemini-2.0-flash")
 * @param tokensUsed - Token usage breakdown
 * @param costUSD - Total cost in USD
 * @param latencyMs - Execution time in milliseconds
 * @param status - Execution status ("success" or "error")
 * @param traceId - Optional tracing ID for observability
 * @param errorMessage - Optional error message if status is "error"
 * @returns ID of the created workflow run entry
 *
 * @example
 * ```typescript
 * const runId = await ctx.runMutation("cost_tracking:createWorkflowRun", {
 *   companyId: user.companyId,
 *   flowName: "autoDispatchFlow",
 *   input: { shipments: [...] },
 *   output: { recommendations: [...] },
 *   model: "gemini-2.0-flash",
 *   tokensUsed: { input: 1000, output: 500, total: 1500 },
 *   costUSD: 0.000225,
 *   latencyMs: 1250,
 *   status: "success",
 *   traceId: "trace-abc123",
 *   triggeredBy: user.userId,
 * });
 * ```
 */
export const createWorkflowRun = mutation({
  args: {
    companyId: v.id("companies"),
    flowName: v.string(),
    input: v.any(),
    output: v.any(),
    model: v.string(),
    tokensUsed: v.object({
      input: v.number(),
      output: v.number(),
      total: v.number(),
    }),
    costUSD: v.number(),
    latencyMs: v.number(),
    status: v.string(),
    traceId: v.optional(v.string()),
    triggeredBy: v.optional(v.string()),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Validate token counts are reasonable
    if (args.tokensUsed.input < 0 || args.tokensUsed.output < 0) {
      throw new Error("Token counts cannot be negative");
    }

    if (args.tokensUsed.total !== args.tokensUsed.input + args.tokensUsed.output) {
      throw new Error("Total token count must equal input + output");
    }

    // Validate cost is non-negative
    if (args.costUSD < 0) {
      throw new Error("Cost cannot be negative");
    }

    // Validate status
    if (!["success", "error"].includes(args.status)) {
      throw new Error('Status must be "success" or "error"');
    }

    // Create the workflow run entry
    const workflowRunId = await ctx.db.insert("ai_workflow_runs", {
      companyId: args.companyId,
      flowName: args.flowName,
      input: args.input,
      output: args.output,
      model: args.model,
      tokensUsed: args.tokensUsed,
      costUSD: args.costUSD,
      latencyMs: args.latencyMs,
      status: args.status,
      errorMessage: args.errorMessage,
      traceId: args.traceId || `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      triggeredBy: args.triggeredBy || "system",
      timestamp: Date.now(),
    });

    return workflowRunId;
  },
});

/**
 * Update company monthly budget (admin only)
 *
 * Allows admins to adjust the monthly AI spending budget for a company.
 * This should be called through an admin-protected endpoint.
 *
 * @param companyId - Company ID to update
 * @param monthlyBudget - New monthly budget in USD
 * @returns Success status
 *
 * @example
 * ```typescript
 * await ctx.runMutation("cost_tracking:updateBudget", {
 *   companyId: "comp_abc123",
 *   monthlyBudget: 100.00, // $100/month
 * });
 * ```
 */
export const updateBudget = mutation({
  args: {
    companyId: v.id("companies"),
    monthlyBudget: v.number(),
  },
  handler: async (ctx, args) => {
    // Validate budget is positive
    if (args.monthlyBudget < 0) {
      throw new Error("Monthly budget cannot be negative");
    }

    // Get the company
    const company = await ctx.db.get(args.companyId);

    if (!company) {
      throw new Error(`Company not found: ${args.companyId}`);
    }

    // Update the monthly budget in aiConfig
    await ctx.db.patch(args.companyId, {
      aiConfig: {
        ...company.aiConfig,
        monthlyBudget: args.monthlyBudget,
      },
    });

    return { success: true, newBudget: args.monthlyBudget };
  },
});

/**
 * Create a budget alert exception
 *
 * When a company exceeds budget thresholds, create an exception entry
 * to notify managers and track budget violations.
 *
 * @param companyId - Company ID
 * @param threshold - Threshold percentage (e.g., 80, 95, 100)
 * @param currentSpend - Current monthly spend in USD
 * @param monthlyBudget - Monthly budget in USD
 * @returns ID of the created exception
 */
export const createBudgetAlert = mutation({
  args: {
    companyId: v.id("companies"),
    threshold: v.number(),
    currentSpend: v.number(),
    monthlyBudget: v.number(),
  },
  handler: async (ctx, args) => {
    const thresholdPercent = args.threshold;
    let severity: "medium" | "high" | "critical" = "medium";
    if (thresholdPercent >= 100) {
      severity = "critical";
    } else if (thresholdPercent >= 95) {
      severity = "high";
    }

    const exceptionId = await ctx.db.insert("exceptions", {
      companyId: args.companyId,
      type: "budget_exceeded",
      severity,
      resolved: false,
      relatedEntityType: "company",
      relatedEntityId: args.companyId,
      detectedByAI: false,
      description: `AI budget threshold exceeded: ${thresholdPercent}% of monthly budget used. ` +
        `Current spend: $${args.currentSpend.toFixed(2)} of $${args.monthlyBudget.toFixed(2)}`,
      evidence: {
        metadata: {
          thresholdPercent,
          currentSpend: args.currentSpend,
          monthlyBudget: args.monthlyBudget,
          exceededAt: Date.now(),
        },
      },
      createdAt: Date.now(),
    });

    return exceptionId;
  },
});
