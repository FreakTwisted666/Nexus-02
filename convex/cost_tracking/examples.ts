/**
 * NEXUS AI Cost Tracking - Usage Examples
 *
 * Comprehensive examples demonstrating how to use the cost tracking system
 * in Genkit flows, Convex actions, and client applications.
 *
 * @module convex/cost_tracking/examples
 */

import type { ActionCtx } from "../_generated/server";

import {
  checkExecutionAllowed,
  logWorkflowExecution,
  getCostDashboard,
  calculateAICost,
  estimateMaxCost,
  formatCost,
} from "./index";

// ============================================================================
// EXAMPLE 1: Complete Genkit Flow with Cost Tracking
// ============================================================================

/**
 * Example: Auto-dispatch flow with full cost tracking integration
 *
 * This demonstrates the recommended pattern for integrating cost tracking
 * into Genkit AI workflows.
 */
export async function autoDispatchFlowWithCostTracking(
  context: ActionCtx,
  input: { companyId: string; shipments: unknown[] }
) {
  const startTime = Date.now();
  const flowName = "autoDispatchFlow";
  const modelName = "gemini-2.0-flash";

  try {
    // STEP 1: Check if execution is allowed (rate limit + budget)
    const check = await checkExecutionAllowed(context, {
      companyId: input.companyId,
      tier: "pro", // TODO: Get from company profile
      flowName,
      modelName,
    });

    if (!check.allowed) {
      throw new Error(`Workflow execution blocked: ${check.reason}`);
    }

    console.log(`[Cost Tracking] Execution allowed. Rate limit remaining: ${check.rateLimit.remaining}, Budget remaining: $${check.budget.remaining}`);

    // STEP 2: Execute the AI workflow
    const result = await runAutoDispatchLogic(context, input.shipments);

    // STEP 3: Calculate token usage (from Genkit response)
    const inputTokens = result.usage.inputTokens;
    const outputTokens = result.usage.outputTokens;

    // STEP 4: Log the workflow execution with cost
    const workflowRunId = await logWorkflowExecution(context, {
      companyId: input.companyId,
      flowName,
      model: modelName,
      input: { shipmentCount: input.shipments.length },
      output: { recommendationCount: result.recommendations.length },
      inputTokens,
      outputTokens,
      latencyMs: Date.now() - startTime,
      status: "success",
      traceId: result.traceId,
      triggeredBy: context.userId,
    });

    const cost = calculateAICost(modelName, inputTokens, outputTokens);

    console.log(`[Cost Tracking] Workflow logged: ${workflowRunId}`);
    console.log(`[Cost Tracking] Cost: ${formatCost(cost.totalCost)}`);

    // STEP 5: Check and create budget alert if needed
    await context.runMutation("cost_tracking:checkAndAlertBudget", {
      companyId: input.companyId,
    });

    return result;

  } catch (error) {
    // Log failed execution
    await logWorkflowExecution(context, {
      companyId: input.companyId,
      flowName,
      model: modelName,
      input: { shipmentCount: input.shipments.length },
      output: null,
      inputTokens: 0,
      outputTokens: 0,
      latencyMs: Date.now() - startTime,
      status: "error",
      triggeredBy: context.userId,
      errorMessage: error instanceof Error ? error.message : "Unknown error",
    });

    throw error;
  }
}

// ============================================================================
// EXAMPLE 2: Pre-execution Budget Check
// ============================================================================

/**
 * Example: Check budget before expensive workflow
 *
 * Use this pattern to provide early feedback to users when budgets are low.
 */
export async function validateBudgetBeforeExecution(
  context: ActionCtx,
  companyId: string,
  flowName: string,
  modelName: string
): Promise<{ allowed: boolean; message?: string }> {
  // Estimate maximum cost for this flow
  const estimatedMaxCost = estimateMaxCost(flowName, modelName);

  console.log(`[Cost Tracking] Estimated max cost: ${formatCost(estimatedMaxCost)}`);

  // Check budget
  const budget = await context.runQuery("cost_tracking:checkBudget", {
    companyId,
    estimatedCost: estimatedMaxCost,
  });

  if (!budget.allowed) {
    return {
      allowed: false,
      message: `Insufficient budget. Required: $${estimatedMaxCost.toFixed(6)}, Remaining: $${budget.remaining.toFixed(2)}`,
    };
  }

  // Warn if approaching budget limit
  if (budget.alertThreshold === "warning") {
    return {
      allowed: true,
      message: `Warning: Budget at ${budget.percentageUsed}%. Consider increasing budget.`,
    };
  }

  if (budget.alertThreshold === "critical") {
    return {
      allowed: true,
      message: `Critical: Budget at ${budget.percentageUsed}%. Strongly recommend increasing budget.`,
    };
  }

  return { allowed: true };
}

// ============================================================================
// EXAMPLE 3: Client-side Cost Dashboard
// ============================================================================

/**
 * Example: React hook for cost monitoring dashboard
 *
 * This demonstrates how to display cost information in a client application.
 */
export function useCostDashboard(companyId: string) {
  // In a real React app, this would use useQuery from Convex
  // Example implementation:

  /*
  import { useQuery } from "convex/react";
  import { api } from "../convex/_generated/api";

  function CostDashboard({ companyId }: { companyId: string }) {
    const summary = useQuery(api.cost_tracking.getCostSummary, { companyId });
    const budgetStatus = useQuery(api.cost_tracking.getBudgetStatus, { companyId });
    const recentRuns = useQuery(api.cost_tracking.getRecentRuns, { companyId, limit: 10 });

    if (!summary || !budgetStatus) return <div>Loading...</div>;

    return (
      <div className="cost-dashboard">
        <h2>AI Cost Dashboard</h2>

        <div className="budget-status">
          <h3>Monthly Budget</h3>
          <ProgressBar
            value={budgetStatus.percentageUsed}
            max={100}
            color={budgetStatus.alertLevel === "exceeded" ? "red" : "green"}
          />
          <p>${budgetStatus.spent} of ${budgetStatus.monthlyBudget} spent</p>
          <p>${budgetStatus.remaining} remaining</p>
        </div>

        <div className="monthly-summary">
          <h3>This Month</h3>
          <p>Total Cost: ${summary.monthly.totalCostUSD}</p>
          <p>Requests: {summary.monthly.requestCount}</p>
          <p>Avg Cost/Request: ${summary.monthly.avgCostPerRequest}</p>
        </div>

        <div className="cost-by-flow">
          <h3>Cost by Flow</h3>
          {Object.entries(summary.monthly.costsByFlow).map(([flow, data]) => (
            <div key={flow}>
              <span>{flow}</span>
              <span>${data.cost.toFixed(6)} ({data.count} requests)</span>
            </div>
          ))}
        </div>

        <div className="recent-runs">
          <h3>Recent Executions</h3>
          {recentRuns?.map((run) => (
            <div key={run._id}>
              <span>{run.flowName}</span>
              <span>${run.costUSD.toFixed(6)}</span>
              <span>{run.status}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  */
}

// ============================================================================
// EXAMPLE 4: Batch Operations with Cost Tracking
// ============================================================================

/**
 * Example: Batch workflow execution with aggregate cost tracking
 *
 * Use this pattern when running multiple workflows in sequence.
 */
export async function executeBatchWorkflows(
  context: ActionCtx,
  companyId: string,
  items: unknown[]
) {
  const batchStartTime = Date.now();
  const results = [];
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalCost = 0;
  let successCount = 0;
  let errorCount = 0;

  for (const [index, item] of items.entries()) {
    try {
      const itemStartTime = Date.now();

      // Execute workflow for this item
      const result = await processSingleItem(context, item);

      const itemTokens = result.usage;
      totalInputTokens += itemTokens.inputTokens;
      totalOutputTokens += itemTokens.outputTokens;

      const itemCost = calculateAICost("gemini-2.0-flash", itemTokens.inputTokens, itemTokens.outputTokens);
      totalCost += itemCost.totalCost;

      // Log individual workflow
      await logWorkflowExecution(context, {
        companyId,
        flowName: "batchProcessing",
        model: "gemini-2.0-flash",
        input: { batchIndex: index, itemId: item.id },
        output: { success: true },
        inputTokens: itemTokens.inputTokens,
        outputTokens: itemTokens.outputTokens,
        latencyMs: Date.now() - itemStartTime,
        status: "success",
        triggeredBy: context.userId,
      });

      successCount++;
      results.push({ success: true, data: result.data });

    } catch (error) {
      errorCount++;
      results.push({ success: false, error: error.message });
    }
  }

  // Log aggregate batch execution
  await logWorkflowExecution(context, {
    companyId,
    flowName: "batchProcessing:aggregate",
    model: "gemini-2.0-flash",
    input: { itemCount: items.length },
    output: { successCount, errorCount },
    inputTokens: totalInputTokens,
    outputTokens: totalOutputTokens,
    latencyMs: Date.now() - batchStartTime,
    status: successCount > 0 ? "success" : "error",
    triggeredBy: context.userId,
  });

  console.log(`[Batch Processing] Complete:`);
  console.log(`  Total items: ${items.length}`);
  console.log(`  Success: ${successCount}, Errors: ${errorCount}`);
  console.log(`  Total cost: ${formatCost(totalCost)}`);
  console.log(`  Avg cost per item: ${formatCost(totalCost / items.length)}`);

  return results;
}

// ============================================================================
// EXAMPLE 5: Cost-based Routing
// ============================================================================

/**
 * Example: Route requests to different models based on budget
 *
 * Use this pattern to automatically downgrade to cheaper models when budget is low.
 */
export async function selectModelByBudget(
  context: ActionCtx,
  companyId: string,
  flowName: string
): Promise<{ model: string; reason: string }> {
  const budgetStatus = await context.runQuery("cost_tracking:getBudgetStatus", {
    companyId,
  });

  const budgetRemaining = budgetStatus.remaining;
  const budgetPercentage = budgetStatus.percentageUsed;

  // If budget is critical, use cheapest model
  if (budgetPercentage >= 95) {
    return {
      model: "gemini-1.5-flash",
      reason: `Budget critical (${budgetPercentage.toFixed(1)}%). Using flash model to minimize cost.`,
    };
  }

  // If budget is warning level, use mid-tier model
  if (budgetPercentage >= 80) {
    return {
      model: "gemini-1.5-flash",
      reason: `Budget warning (${budgetPercentage.toFixed(1)}%). Using flash model to conserve budget.`,
    };
  }

  // If remaining budget is low, avoid expensive models
  if (budgetRemaining < 10) {
    return {
      model: "gemini-1.5-flash",
      reason: `Low remaining budget ($${budgetRemaining.toFixed(2)}). Using flash model.`,
    };
  }

  // Default to premium model
  return {
    model: "gemini-2.0-flash",
    reason: "Budget sufficient. Using premium model for best quality.",
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Placeholder for actual auto-dispatch logic
 */
async function runAutoDispatchLogic(context: ActionCtx, shipments: unknown[]) {
  // This would contain the actual Genkit flow logic
  return {
    recommendations: [] as any[],
    usage: { inputTokens: 1000, outputTokens: 500 },
    traceId: "trace-123",
  };
}

/**
 * Placeholder for single item processing
 */
async function processSingleItem(context: ActionCtx, item: unknown) {
  // This would contain the actual processing logic
  return {
    data: {},
    usage: { inputTokens: 100, outputTokens: 50 },
  };
}
