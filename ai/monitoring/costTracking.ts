/**
 * NEXUS AI Cost Tracking & Budget Monitoring
 *
 * This module provides comprehensive token usage tracking, cost calculation,
 * and budget enforcement for all AI workflows in the NEXUS platform.
 *
 * Features:
 * - Token usage tracking per model and flow
 * - Real-time cost calculation using current pricing
 * - Budget monitoring with alert thresholds (80%, 100%)
 * - Automatic workflow execution logging to Convex
 * - Flow wrapper for seamless integration with Genkit
 *
 * Integration with Convex:
 * - Logs to ai_workflow_runs table
 * - Queries monthlyBudget from companies table
 * - Checks cost_tracking queries for budget status
 *
 * @module ai/monitoring/costTracking
 */

import { z } from 'genkit';
import { createLogger } from '../lib/utils';

// Create logger for cost tracking
const logger = createLogger({ context: 'costTracking' });

// ===== MODEL PRICING =====

/**
 * AI Model pricing configuration (USD per 1M tokens)
 *
 * Prices as of 2025:
 * - gemini-2.0-flash: $0.075 input / $0.30 output
 * - gemini-1.5-pro: $1.25 input / $5.0 output
 * - gemini-1.5-flash: $0.075 input / $0.30 output
 */
export const MODEL_PRICING = {
  'gemini-2.0-flash': {
    inputCostPerMillion: 0.075,
    outputCostPerMillion: 0.30,
  },
  'gemini-1.5-pro': {
    inputCostPerMillion: 1.25,
    outputCostPerMillion: 5.00,
  },
  'gemini-1.5-flash': {
    inputCostPerMillion: 0.075,
    outputCostPerMillion: 0.30,
  },
  'gpt-4o': {
    inputCostPerMillion: 2.50,
    outputCostPerMillion: 10.00,
  },
  'gpt-4o-mini': {
    inputCostPerMillion: 0.15,
    outputCostPerMillion: 0.60,
  },
} as const;

/**
 * Supported model names
 */
export type SupportedModel = keyof typeof MODEL_PRICING;

/**
 * Budget alert thresholds
 */
export const BUDGET_THRESHOLDS = {
  WARNING: 0.8,   // 80% - Send warning alert
  CRITICAL: 0.95, // 95% - Send critical alert
  BLOCKED: 1.0,   // 100% - Block execution
} as const;

// ===== TYPE DEFINITIONS =====

/**
 * Token usage summary
 */
export interface TokenUsage {
  input: number;
  output: number;
  total: number;
}

/**
 * Cost breakdown for a workflow execution
 */
export interface CostBreakdown {
  inputCost: number;
  outputCost: number;
  totalCost: number;
  currency: 'USD';
}

/**
 * Budget status for a company
 */
export interface BudgetStatus {
  monthlyBudget: number;
  currentSpend: number;
  remaining: number;
  percentageUsed: number;
  alertLevel: 'ok' | 'warning' | 'critical' | 'exceeded';
}

/**
 * Workflow execution metadata for logging
 */
export interface WorkflowExecutionMetadata {
  companyId: string;
  flowName: string;
  model: SupportedModel;
  input: unknown;
  output: unknown;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  status: 'success' | 'error';
  errorMessage?: string;
  traceId: string;
  triggeredBy: string;
}

/**
 * Cost tracking result from flow execution
 */
export interface CostTrackingResult {
  workflowRunId: string;
  tokenUsage: TokenUsage;
  costBreakdown: CostBreakdown;
  budgetStatus: BudgetStatus;
  shouldAlert: boolean;
}

// ===== COST CALCULATION =====

/**
 * Calculate cost for token usage
 *
 * @param model - AI model name
 * @param inputTokens - Number of input tokens
 * @param outputTokens - Number of output tokens
 * @returns Cost breakdown in USD
 *
 * @example
 * ```typescript
 * const cost = calculateCost('gemini-2.0-flash', 1000, 500);
 * console.log(cost.totalCost); // 0.000225
 * ```
 */
export function calculateCost(
  model: SupportedModel,
  inputTokens: number,
  outputTokens: number
): CostBreakdown {
  const pricing = MODEL_PRICING[model];

  if (!pricing) {
    throw new Error(`Unsupported model: ${model}`);
  }

  const inputCost = (inputTokens / 1_000_000) * pricing.inputCostPerMillion;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputCostPerMillion;
  const totalCost = inputCost + outputCost;

  return {
    inputCost: Number(inputCost.toFixed(8)),
    outputCost: Number(outputCost.toFixed(8)),
    totalCost: Number(totalCost.toFixed(8)),
    currency: 'USD',
  };
}

/**
 * Validate token counts
 *
 * @param inputTokens - Input token count
 * @param outputTokens - Output token count
 * @throws Error if token counts are invalid
 */
export function validateTokenCounts(
  inputTokens: number,
  outputTokens: number
): void {
  if (inputTokens < 0 || outputTokens < 0) {
    throw new Error('Token counts cannot be negative');
  }

  if (inputTokens === 0 && outputTokens === 0) {
    throw new Error('At least one token count must be greater than zero');
  }

  // Sanity check: warn if extremely high
  const MAX_TOKENS = 1_000_000;
  if (inputTokens > MAX_TOKENS || outputTokens > MAX_TOKENS) {
    logger.warn('Extremely high token count detected', {
      inputTokens,
      outputTokens,
    });
  }
}

/**
 * Create token usage summary
 *
 * @param inputTokens - Input token count
 * @param outputTokens - Output token count
 * @returns Token usage object
 */
export function createTokenUsage(
  inputTokens: number,
  outputTokens: number
): TokenUsage {
  return {
    input: inputTokens,
    output: outputTokens,
    total: inputTokens + outputTokens,
  };
}

// ===== BUDGET MONITORING =====

/**
 * Calculate budget status from current spend and budget
 *
 * @param currentSpend - Current monthly spend in USD
 * @param monthlyBudget - Monthly budget limit in USD
 * @returns Budget status with alert level
 *
 * @example
 * ```typescript
 * const status = getBudgetStatus(45.50, 100.00);
 * console.log(status.alertLevel); // 'warning' (45.5% used)
 * ```
 */
export function getBudgetStatus(
  currentSpend: number,
  monthlyBudget: number
): BudgetStatus {
  const percentageUsed = currentSpend / monthlyBudget;
  const remaining = monthlyBudget - currentSpend;

  let alertLevel: BudgetStatus['alertLevel'] = 'ok';
  if (percentageUsed >= BUDGET_THRESHOLDS.BLOCKED) {
    alertLevel = 'exceeded';
  } else if (percentageUsed >= BUDGET_THRESHOLDS.CRITICAL) {
    alertLevel = 'critical';
  } else if (percentageUsed >= BUDGET_THRESHOLDS.WARNING) {
    alertLevel = 'warning';
  }

  return {
    monthlyBudget,
    currentSpend,
    remaining,
    percentageUsed,
    alertLevel,
  };
}

/**
 * Check if workflow execution should be allowed based on budget
 *
 * @param budgetStatus - Current budget status
 * @param estimatedCost - Estimated cost for this execution
 * @returns Object with allowed status and reason
 *
 * @example
 * ```typescript
 * const status = getBudgetStatus(45.50, 100.00);
 * const check = checkBudgetAllowed(status, 0.50);
 * if (!check.allowed) {
 *   throw new Error(check.reason);
 * }
 * ```
 */
export function checkBudgetAllowed(
  budgetStatus: BudgetStatus,
  estimatedCost: number
): { allowed: boolean; reason?: string } {
  // Check if budget is already exceeded
  if (budgetStatus.alertLevel === 'exceeded') {
    return {
      allowed: false,
      reason: `Monthly budget exceeded ($${budgetStatus.currentSpend.toFixed(2)} / $${budgetStatus.monthlyBudget.toFixed(2)}). ` +
        `AI workflow execution blocked. Please increase budget or contact support.`,
    };
  }

  // Check if this execution would exceed budget
  if (budgetStatus.currentSpend + estimatedCost > budgetStatus.monthlyBudget) {
    return {
      allowed: false,
      reason: `Insufficient budget for this execution. ` +
        `Estimated cost: $${estimatedCost.toFixed(4)}, ` +
        `Remaining budget: $${budgetStatus.remaining.toFixed(2)}.`,
    };
  }

  return { allowed: true };
}

/**
 * Determine if budget alert should be sent
 *
 * @param budgetStatus - Current budget status
 * @param previousAlertLevel - Previous alert level (to avoid duplicate alerts)
 * @returns True if alert should be sent
 */
export function shouldSendBudgetAlert(
  budgetStatus: BudgetStatus,
  previousAlertLevel?: BudgetStatus['alertLevel']
): boolean {
  // Don't alert if already at same level
  if (previousAlertLevel === budgetStatus.alertLevel) {
    return false;
  }

  // Alert if we've reached warning threshold or worse
  return ['warning', 'critical', 'exceeded'].includes(budgetStatus.alertLevel);
}

// ===== AGGREGATION FUNCTIONS =====

/**
 * Aggregate costs by flow name for a time window
 *
 * This function would typically query Convex for workflow runs
 * and aggregate costs by flow. This is a placeholder for the
 * actual implementation that would use Convex queries.
 *
 * @param flowName - Name of the flow to aggregate
 * @param timeWindow - Time window in hours (default: 24)
 * @returns Aggregated cost data
 *
 * @example
 * ```typescript
 * const costs = await aggregateCostByFlow('autoDispatchFlow', 24);
 * console.log(costs.totalCost); // Total cost for this flow in last 24h
 * ```
 */
export async function aggregateCostByFlow(
  flowName: string,
  timeWindow: number = 24
): Promise<{
  flowName: string;
  timeWindowHours: number;
  totalExecutions: number;
  totalTokens: TokenUsage;
  totalCost: number;
  avgCostPerExecution: number;
  avgLatencyMs: number;
}> {
  // This would typically query Convex:
  // const runs = await ctx.runQuery('cost_tracking:getByFlowAndTimeWindow', {
  //   flowName,
  //   timeWindow,
  // });

  // Placeholder implementation
  return {
    flowName,
    timeWindowHours: timeWindow,
    totalExecutions: 0,
    totalTokens: { input: 0, output: 0, total: 0 },
    totalCost: 0,
    avgCostPerExecution: 0,
    avgLatencyMs: 0,
  };
}

/**
 * Get daily cost summary for a company
 *
 * This function would typically query Convex for workflow runs
 * and aggregate costs by day. This is a placeholder for the
 * actual implementation that would use Convex queries.
 *
 * @param companyId - Company ID
 * @param date - Date to get summary for (default: today)
 * @returns Daily cost summary
 *
 * @example
 * ```typescript
 * const summary = await getDailyCostSummary('comp_abc123', new Date());
 * console.log(summary.totalCost); // Total cost for today
 * ```
 */
export async function getDailyCostSummary(
  companyId: string,
  date: Date = new Date()
): Promise<{
  companyId: string;
  date: string;
  totalExecutions: number;
  totalTokens: TokenUsage;
  totalCost: number;
  costByFlow: Array<{ flowName: string; cost: number; executions: number }>;
  costByModel: Array<{ model: string; cost: number; executions: number }>;
}> {
  // This would typically query Convex:
  // const runs = await ctx.runQuery('cost_tracking:getDailySummary', {
  //   companyId,
  //   date,
  // });

  // Placeholder implementation
  return {
    companyId,
    date: date.toISOString().split('T')[0],
    totalExecutions: 0,
    totalTokens: { input: 0, output: 0, total: 0 },
    totalCost: 0,
    costByFlow: [],
    costByModel: [],
  };
}

// ===== FLOW WRAPPER =====

/**
 * Flow context interface for Genkit integration
 *
 * This matches the context object passed to Genkit flows.
 */
export interface FlowContext {
  runQuery: <T = unknown>(query: string, args: Record<string, unknown>) => Promise<T>;
  runMutation: <T = unknown>(mutation: string, args: Record<string, unknown>) => Promise<T>;
  traceId?: string;
  userId?: string;
}

/**
 * Options for executing a flow with cost tracking
 */
export interface FlowExecutionOptions {
  companyId: string;
  flowName: string;
  model: SupportedModel;
  triggeredBy: string;
  estimatedCost?: number;
  enableBudgetCheck?: boolean;
}

/**
 * Execute a flow with automatic cost tracking and budget monitoring
 *
 * This wrapper function:
 * 1. Checks budget before execution (if enabled)
 * 2. Executes the flow
 * 3. Captures token usage and cost
 * 4. Logs to ai_workflow_runs table
 * 5. Returns result with cost metadata
 *
 * @param context - Flow context from Genkit
 * @param options - Execution options
 * @param flowFn - The flow function to execute
 * @returns Flow result with cost tracking metadata
 *
 * @example
 * ```typescript
 * // In a Genkit flow
 * export const autoDispatchFlow = ai.defineFlow(
 *   {
 *     name: 'autoDispatchFlow',
 *     inputSchema: z.object({ companyId: z.string() }),
 *     outputSchema: z.object({ recommendations: z.array(z.unknown()) }),
 *   },
 *   async (input, flowContext) => {
 *     const result = await executeWithCostTracking(
 *       flowContext,
 *       {
 *         companyId: input.companyId,
 *         flowName: 'autoDispatchFlow',
 *         model: 'gemini-2.0-flash',
 *         triggeredBy: flowContext.userId || 'system',
 *         enableBudgetCheck: true,
 *       },
 *       async () => {
 *         // Actual flow logic here
 *         const shipments = await ai.tool('getUnassignedShipments')({ ... });
 *         const drivers = await ai.tool('getActiveDrivers')({ ... });
 *         const llmResponse = await ai.prompt('dispatchPrompt')({ ... });
 *         return { recommendations: llmResponse.output };
 *       }
 *     );
 *
 *     return result.output;
 *   }
 * );
 * ```
 */
export async function executeWithCostTracking<T>(
  context: FlowContext,
  options: FlowExecutionOptions,
  flowFn: () => Promise<{ output: T; inputTokens?: number; outputTokens?: number }>
): Promise<{ output: T; costTracking: CostTrackingResult }> {
  const startTime = Date.now();
  const traceId = context.traceId || generateTraceId();

  try {
    // Step 1: Check budget if enabled
    let budgetStatus: BudgetStatus | null = null;

    if (options.enableBudgetCheck) {
      const currentSpend = await getCurrentMonthSpend(context, options.companyId);
      const monthlyBudget = await getMonthlyBudget(context, options.companyId);
      budgetStatus = getBudgetStatus(currentSpend, monthlyBudget);

      // Estimate cost if not provided
      const estimatedCost = options.estimatedCost ?? estimateMaxCost(options.flowName, options.model);
      const budgetCheck = checkBudgetAllowed(budgetStatus, estimatedCost);

      if (!budgetCheck.allowed) {
        throw new Error(`Budget check failed: ${budgetCheck.reason}`);
      }

      // Log warning if approaching budget limit
      if (budgetStatus.alertLevel === 'warning' || budgetStatus.alertLevel === 'critical') {
        logger.warn('Budget alert', {
          companyId: options.companyId,
          percentageUsed: (budgetStatus.percentageUsed * 100).toFixed(1) + '%',
          currentSpend: budgetStatus.currentSpend.toFixed(2),
          monthlyBudget: budgetStatus.monthlyBudget.toFixed(2),
          alertLevel: budgetStatus.alertLevel,
        });
      }
    }

    // Step 2: Execute the flow
    const result = await flowFn();
    const latencyMs = Date.now() - startTime;

    // Step 3: Calculate cost
    // Note: In a real Genkit flow, you'd get token counts from the LLM response
    // For now, we'll use provided counts or estimate
    const inputTokens = result.inputTokens ?? estimateInputTokens(options.flowName);
    const outputTokens = result.outputTokens ?? estimateOutputTokens(options.flowName);

    validateTokenCounts(inputTokens, outputTokens);
    const tokenUsage = createTokenUsage(inputTokens, outputTokens);
    const costBreakdown = calculateCost(options.model, inputTokens, outputTokens);

    // Step 4: Log to Convex
    const workflowRunId = await context.runMutation('cost_tracking:createWorkflowRun', {
      companyId: options.companyId,
      flowName: options.flowName,
      input: {}, // Would be populated from actual input
      output: result.output,
      model: options.model,
      tokensUsed: tokenUsage,
      costUSD: costBreakdown.totalCost,
      latencyMs,
      status: 'success',
      traceId,
      triggeredBy: options.triggeredBy,
    });

    // Step 5: Return result with cost metadata
    return {
      output: result.output,
      costTracking: {
        workflowRunId,
        tokenUsage,
        costBreakdown,
        budgetStatus: budgetStatus || {
          monthlyBudget: 0,
          currentSpend: 0,
          remaining: 0,
          percentageUsed: 0,
          alertLevel: 'ok',
        },
        shouldAlert: budgetStatus ? shouldSendBudgetAlert(budgetStatus) : false,
      },
    };
  } catch (error) {
    // Log failed execution
    const latencyMs = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);

    await context.runMutation('cost_tracking:createWorkflowRun', {
      companyId: options.companyId,
      flowName: options.flowName,
      input: {},
      output: null,
      model: options.model,
      tokensUsed: { input: 0, output: 0, total: 0 },
      costUSD: 0,
      latencyMs,
      status: 'error',
      traceId,
      triggeredBy: options.triggeredBy,
      errorMessage,
    }).catch((logError) => {
      logger.error('Failed to log error', { flowName: options.flowName }, logError);
    });

    throw error;
  }
}

// ===== HELPER FUNCTIONS =====

/**
 * Get current month's spend for a company
 *
 * @param context - Flow context
 * @param companyId - Company ID
 * @returns Current month's total spend in USD
 */
async function getCurrentMonthSpend(context: FlowContext, companyId: string): Promise<number> {
  try {
    const result = await context.runQuery('cost_tracking:getCurrentMonthSpend', { companyId });
    return result?.totalSpend ?? 0;
  } catch (error) {
    logger.error('Failed to get current spend', { companyId }, error);
    return 0;
  }
}

/**
 * Get monthly budget for a company
 *
 * @param context - Flow context
 * @param companyId - Company ID
 * @returns Monthly budget in USD
 */
async function getMonthlyBudget(context: FlowContext, companyId: string): Promise<number> {
  try {
    const company = await context.runQuery('companies:get', { id: companyId });
    return company?.aiConfig?.monthlyBudget ?? 100; // Default $100 if not set
  } catch (error) {
    logger.error('Failed to get monthly budget', { companyId }, error);
    return 100; // Default fallback
  }
}

/**
 * Estimate maximum tokens for input based on flow type
 *
 * @param flowName - Name of the flow
 * @returns Estimated input token count
 */
function estimateInputTokens(flowName: string): number {
  const estimates: Record<string, number> = {
    autoDispatchFlow: 5000,
    fraudDetectionFlow: 2000,
    predictiveMaintenanceFlow: 3000,
    managerAssistantFlow: 1000,
  };
  return estimates[flowName] ?? 2000;
}

/**
 * Estimate maximum tokens for output based on flow type
 *
 * @param flowName - Name of the flow
 * @returns Estimated output token count
 */
function estimateOutputTokens(flowName: string): number {
  const estimates: Record<string, number> = {
    autoDispatchFlow: 1000,
    fraudDetectionFlow: 500,
    predictiveMaintenanceFlow: 800,
    managerAssistantFlow: 2000,
  };
  return estimates[flowName] ?? 1000;
}

/**
 * Estimate maximum cost for a flow execution
 *
 * @param flowName - Name of the flow
 * @param model - AI model being used
 * @returns Estimated maximum cost in USD
 */
export function estimateMaxCost(flowName: string, model: SupportedModel): number {
  const inputTokens = estimateInputTokens(flowName);
  const outputTokens = estimateOutputTokens(flowName);
  const cost = calculateCost(model, inputTokens, outputTokens);

  // Multiply by 2 for safety margin
  return cost.totalCost * 2;
}

// ===== EXPORTS =====

/**
 * Cost tracking module for AI workflow monitoring
 *
 * @example
 * ```typescript
 * import { executeWithCostTracking, calculateCost, getBudgetStatus } from './costTracking';
 *
 * // Use in Genkit flow
 * const result = await executeWithCostTracking(context, options, flowFn);
 *
 * // Calculate cost independently
 * const cost = calculateCost('gemini-2.0-flash', 1000, 500);
 *
 * // Check budget status
 * const status = getBudgetStatus(currentSpend, monthlyBudget);
 * ```
 */
export default {
  calculateCost,
  validateTokenCounts,
  createTokenUsage,
  getBudgetStatus,
  checkBudgetAllowed,
  shouldSendBudgetAlert,
  aggregateCostByFlow,
  getDailyCostSummary,
  executeWithCostTracking,
  estimateMaxCost,
  MODEL_PRICING,
  BUDGET_THRESHOLDS,
};
