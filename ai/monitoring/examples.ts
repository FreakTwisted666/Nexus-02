/**
 * Cost Tracking Usage Examples
 *
 * This file demonstrates how to integrate cost tracking into Genkit flows
 * for the NEXUS Fleet Management Platform.
 *
 * @module ai/monitoring/examples
 */

import { z } from 'genkit';

import { ai } from '../genkit.config.js';

import {
  executeWithCostTracking,
  calculateCost,
  getBudgetStatus,
  checkBudgetAllowed,
  estimateMaxCost,
  type FlowContext,
  type SupportedModel,
} from './costTracking.js';

// ===== EXAMPLE 1: Basic Cost Calculation =====

/**
 * Example 1: Calculate cost for a single AI model call
 */
export async function exampleCalculateCost() {
  const model: SupportedModel = 'gemini-2.0-flash';
  const inputTokens = 1500;
  const outputTokens = 800;

  const costBreakdown = calculateCost(model, inputTokens, outputTokens);

  console.log('Cost Breakdown:');
  console.log(`  Input Cost: $${costBreakdown.inputCost}`);
  console.log(`  Output Cost: $${costBreakdown.outputCost}`);
  console.log(`  Total Cost: $${costBreakdown.totalCost}`);

  // Output:
  // Cost Breakdown:
  //   Input Cost: $0.0001125
  //   Output Cost: $0.00024
  //   Total Cost: $0.0003525
}

// ===== EXAMPLE 2: Budget Status Check =====

/**
 * Example 2: Check if company has sufficient budget
 */
export async function exampleBudgetCheck() {
  const monthlyBudget = 100; // $100 per month
  const currentSpend = 45.50; // $45.50 spent so far
  const estimatedCost = 0.50; // Estimated $0.50 for this execution

  // Get budget status
  const budgetStatus = getBudgetStatus(currentSpend, monthlyBudget);

  console.log('Budget Status:');
  console.log(`  Monthly Budget: $${budgetStatus.monthlyBudget}`);
  console.log(`  Current Spend: $${budgetStatus.currentSpend}`);
  console.log(`  Remaining: $${budgetStatus.remaining}`);
  console.log(`  Percentage Used: ${(budgetStatus.percentageUsed * 100).toFixed(1)}%`);
  console.log(`  Alert Level: ${budgetStatus.alertLevel}`);

  // Check if execution is allowed
  const budgetCheck = checkBudgetAllowed(budgetStatus, estimatedCost);

  if (!budgetCheck.allowed) {
    console.error(`Execution blocked: ${budgetCheck.reason}`);
    return;
  }

  console.log('Execution allowed: Budget sufficient');

  // Output:
  // Budget Status:
  //   Monthly Budget: $100
  //   Current Spend: $45.50
  //   Remaining: $54.50
  //   Percentage Used: 45.5%
  //   Alert Level: ok
  // Execution allowed: Budget sufficient
}

// ===== EXAMPLE 3: Genkit Flow with Cost Tracking =====

/**
 * Example 3: Genkit flow with automatic cost tracking and budget monitoring
 *
 * This is the recommended pattern for all NEXUS AI workflows.
 */
export const autoDispatchFlow = ai.defineFlow(
  {
    name: 'autoDispatchFlow',
    inputSchema: z.object({
      companyId: z.string(),
      timeWindow: z.string().optional(),
    }),
    outputSchema: z.object({
      recommendations: z.array(
        z.object({
          shipmentId: z.string(),
          driverId: z.string(),
          confidence: z.number(),
          reasoning: z.string(),
        })
      ),
      totalShipments: z.number(),
      totalDrivers: z.number(),
    }),
  },
  async (input, flowContext) => {
    // Execute with automatic cost tracking
    const result = await executeWithCostTracking(
      flowContext as FlowContext,
      {
        companyId: input.companyId,
        flowName: 'autoDispatchFlow',
        model: 'gemini-2.0-flash',
        triggeredBy: flowContext.userId || 'system',
        enableBudgetCheck: true, // Enable budget enforcement
      },
      async () => {
        // ===== ACTUAL FLOW LOGIC =====

        // Step 1: Gather data using Genkit tools
        // Note: In real implementation, these would be actual Genkit tools
        const shipments = await flowContext.runQuery('shipments:listUnassigned', {
          companyId: input.companyId,
        });

        const drivers = await flowContext.runQuery('drivers:listActive', {
          companyId: input.companyId,
        });

        // Step 2: Prepare prompt for LLM
        const prompt = `
          You are a fleet dispatch optimizer. Assign ${shipments.length} shipments
          to ${drivers.length} drivers based on:
          - Driver current location
          - Shipment pickup/delivery coordinates
          - Time windows
          - Driver capacity constraints

          Shipments: ${JSON.stringify(shipments)}
          Drivers: ${JSON.stringify(drivers)}

          Provide optimal assignments in JSON format.
        `;

        // Step 3: Call LLM (this would use actual Genkit LLM call)
        // For this example, we'll simulate the response
        const llmResponse = {
          recommendations: [
            {
              shipmentId: shipments[0]?._id,
              driverId: drivers[0]?._id,
              confidence: 0.95,
              reasoning: 'Closest driver with sufficient capacity',
            },
          ],
          totalShipments: shipments.length,
          totalDrivers: drivers.length,
        };

        // Return with token counts (in real implementation, get from LLM response)
        return {
          output: llmResponse,
          inputTokens: prompt.length / 4, // Rough estimate: 1 token ≈ 4 chars
          outputTokens: JSON.stringify(llmResponse).length / 4,
        };
      }
    );

    // Log cost tracking results
    console.log(`Flow executed successfully:`);
    console.log(`  Workflow Run ID: ${result.costTracking.workflowRunId}`);
    console.log(`  Tokens Used: ${result.costTracking.tokenUsage.total}`);
    console.log(`  Cost: $${result.costTracking.costBreakdown.totalCost.toFixed(6)}`);
    console.log(`  Budget Used: ${(result.costTracking.budgetStatus.percentageUsed * 100).toFixed(1)}%`);

    // Check if budget alert should be sent
    if (result.costTracking.shouldAlert) {
      console.warn(`Budget Alert: ${result.costTracking.budgetStatus.alertLevel.toUpperCase()}`);
      // In production, send alert via push notification or email
    }

    // Return flow output
    return result.output;
  }
);

// ===== EXAMPLE 4: Manual Cost Tracking =====

/**
 * Example 4: Manual cost tracking for more complex scenarios
 *
 * Use this when you need fine-grained control over the tracking process.
 */
export async function exampleManualTracking(
  context: FlowContext,
  companyId: string
) {
  const flowName = 'fraudDetectionFlow';
  const model: SupportedModel = 'gemini-2.0-flash';
  const triggeredBy = 'system';

  // Step 1: Pre-execution budget check
  const currentSpend = await context.runQuery('cost_tracking:getCurrentMonthSpend', {
    companyId,
  });

  const monthlyBudget = await context.runQuery('companies:getBudget', {
    id: companyId,
  });

  const budgetStatus = getBudgetStatus(currentSpend, monthlyBudget);
  const estimatedCost = estimateMaxCost(flowName, model);

  const budgetCheck = checkBudgetAllowed(budgetStatus, estimatedCost);

  if (!budgetCheck.allowed) {
    throw new Error(`Budget exceeded: ${budgetCheck.reason}`);
  }

  console.log(`Budget check passed: $${budgetStatus.remaining.toFixed(2)} remaining`);

  // Step 2: Execute flow logic
  const startTime = Date.now();
  let inputTokens = 0;
  let outputTokens = 0;

  try {
    // ... flow logic here ...

    // Simulate token usage
    inputTokens = 2000;
    outputTokens = 500;

    const latencyMs = Date.now() - startTime;

    // Step 3: Calculate cost
    const costBreakdown = calculateCost(model, inputTokens, outputTokens);

    // Step 4: Log to Convex
    const workflowRunId = await context.runMutation('cost_tracking:createWorkflowRun', {
      companyId,
      flowName,
      input: {},
      output: { fraudDetected: false },
      model,
      tokensUsed: {
        input: inputTokens,
        output: outputTokens,
        total: inputTokens + outputTokens,
      },
      costUSD: costBreakdown.totalCost,
      latencyMs,
      status: 'success',
      traceId: `manual_trace_${Date.now()}`,
      triggeredBy,
    });

    console.log(`Manual tracking complete:`);
    console.log(`  Run ID: ${workflowRunId}`);
    console.log(`  Cost: $${costBreakdown.totalCost.toFixed(6)}`);

    return { success: true, workflowRunId };
  } catch (error) {
    // Log failed execution
    const latencyMs = Date.now() - startTime;

    await context.runMutation('cost_tracking:createWorkflowRun', {
      companyId,
      flowName,
      input: {},
      output: null,
      model,
      tokensUsed: { input: 0, output: 0, total: 0 },
      costUSD: 0,
      latencyMs,
      status: 'error',
      traceId: `manual_trace_${Date.now()}`,
      triggeredBy,
      errorMessage: error instanceof Error ? error.message : String(error),
    });

    throw error;
  }
}

// ===== EXAMPLE 5: Cost Aggregation Queries =====

/**
 * Example 5: Query cost aggregation data
 *
 * These functions would typically be called from the admin dashboard.
 */
export async function exampleCostAggregation(context: FlowContext, companyId: string) {
  // Get daily cost summary
  const dailySummary = await context.runQuery('cost_tracking:getDailySummary', {
    companyId,
    date: new Date().toISOString().split('T')[0],
  });

  console.log('Daily Cost Summary:');
  console.log(`  Date: ${dailySummary.date}`);
  console.log(`  Total Executions: ${dailySummary.totalExecutions}`);
  console.log(`  Total Cost: $${dailySummary.totalCost.toFixed(2)}`);
  console.log(`  Total Tokens: ${dailySummary.totalTokens.total}`);

  // Get cost by flow
  dailySummary.costByFlow.forEach((flow: { flowName: string; cost: number; executions: number }) => {
    console.log(`  ${flow.flowName}: $${flow.cost.toFixed(4)} (${flow.executions} executions)`);
  });

  // Get budget status
  const budgetStatus = await context.runQuery('cost_tracking:getBudgetStatus', {
    companyId,
  });

  console.log('\nBudget Status:');
  console.log(`  Budget: $${budgetStatus.monthlyBudget}`);
  console.log(`  Spent: $${budgetStatus.currentSpend.toFixed(2)}`);
  console.log(`  Remaining: $${budgetStatus.remaining.toFixed(2)}`);
  console.log(`  Alert Level: ${budgetStatus.alertLevel}`);
}

// ===== EXAMPLE 6: Budget Alert Handler =====

/**
 * Example 6: Handle budget alerts
 *
 * This function would be called when budget thresholds are exceeded.
 */
export async function exampleBudgetAlertHandler(
  context: FlowContext,
  companyId: string
) {
  const budgetStatus = await context.runQuery('cost_tracking:getBudgetStatus', {
    companyId,
  });

  if (budgetStatus.alertLevel !== 'ok') {
    // Create exception record for alert
    await context.runMutation('exceptions:create', {
      companyId,
      type: 'budget_alert',
      severity: budgetStatus.alertLevel === 'exceeded' ? 'critical' : 'high',
      resolved: false,
      relatedEntityType: 'company',
      relatedEntityId: companyId,
      detectedByAI: true,
      description: `Budget alert: ${(budgetStatus.percentageUsed * 100).toFixed(1)}% of monthly budget used`,
      evidence: {
        metadata: {
          budgetStatus,
          timestamp: Date.now(),
        },
      },
      createdAt: Date.now(),
    });

    // In production, send push notification to managers
    // await sendPushNotification(companyId, {
    //   title: 'Budget Alert',
    //   body: `AI budget at ${budgetStatus.percentageUsed * 100}%`,
    //   severity: budgetStatus.alertLevel,
    // });

    console.log(`Budget alert created for ${companyId}: ${budgetStatus.alertLevel}`);
  }
}

// ===== USAGE SUMMARY =====

/**
 * Quick reference for using cost tracking:
 *
 * 1. For simple cost calculation:
 *    const cost = calculateCost('gemini-2.0-flash', inputTokens, outputTokens);
 *
 * 2. For budget checking:
 *    const status = getBudgetStatus(currentSpend, monthlyBudget);
 *    const check = checkBudgetAllowed(status, estimatedCost);
 *
 * 3. For Genkit flows (recommended):
 *    const result = await executeWithCostTracking(context, options, flowFn);
 *
 * 4. For manual tracking:
 *    - Check budget before execution
 *    - Execute flow logic
 *    - Calculate cost
 *    - Log to Convex with runMutation
 *
 * 5. For aggregations:
 *    - Use cost_tracking queries for summaries
 *    - Display in admin dashboard
 *    - Send alerts when thresholds exceeded
 */
