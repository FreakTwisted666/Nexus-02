/**
 * NEXUS AI Cost Tracking Utilities
 *
 * Core utility functions for calculating AI costs and logging workflow runs.
 * These are pure functions that can be used in both Convex functions and Genkit flows.
 *
 * @module convex/cost_tracking/utils
 */

import { calculateTokenCost, getModelPricing } from "./pricing";

/**
 * Token usage summary
 */
export interface TokenUsage {
  input: number;
  output: number;
  total: number;
}

/**
 * Workflow execution metadata for cost tracking
 */
export interface WorkflowExecutionMetadata {
  companyId: string;
  flowName: string;
  modelName: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  status: "success" | "error";
  errorMessage?: string;
  traceId?: string;
  triggeredBy?: string;
}

/**
 * Calculated cost breakdown
 */
export interface CostBreakdown {
  inputCost: number;
  outputCost: number;
  totalCost: number;
  currency: string;
}

/**
 * Calculate AI cost based on model and token usage
 *
 * This is the primary cost calculation function. It supports all models
 * defined in MODEL_PRICING and returns a detailed breakdown.
 *
 * @param modelName - Name of the AI model (e.g., "gemini-2.0-flash")
 * @param inputTokens - Number of input tokens (prompt tokens)
 * @param outputTokens - Number of output tokens (completion tokens)
 * @returns Detailed cost breakdown
 *
 * @example
 * ```typescript
 * const cost = calculateAICost("gemini-2.0-flash", 1000, 500);
 * console.log(cost.totalCost); // e.g., 0.000225 (USD)
 * ```
 */
export function calculateAICost(
  modelName: string,
  inputTokens: number,
  outputTokens: number
): CostBreakdown {
  const pricing = getModelPricing(modelName);

  const inputCost = (inputTokens / 1_000_000) * pricing.inputCostPerMillion;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputCostPerMillion;
  const totalCost = inputCost + outputCost;

  return {
    inputCost: Number(inputCost.toFixed(8)),
    outputCost: Number(outputCost.toFixed(8)),
    totalCost: Number(totalCost.toFixed(8)),
    currency: "USD",
  };
}

/**
 * Validate token counts are non-negative and reasonable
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
    throw new Error("Token counts cannot be negative");
  }

  if (inputTokens === 0 && outputTokens === 0) {
    throw new Error("At least one token count must be greater than zero");
  }

  // Sanity check: extremely high token counts might indicate an error
  const MAX_TOKENS_PER_REQUEST = 1_000_000;
  if (inputTokens > MAX_TOKENS_PER_REQUEST || outputTokens > MAX_TOKENS_PER_REQUEST) {
    throw new Error(
      `Token count exceeds maximum allowed (${MAX_TOKENS_PER_REQUEST} tokens). ` +
      `Input: ${inputTokens}, Output: ${outputTokens}`
    );
  }
}

/**
 * Format cost as a human-readable string
 *
 * @param costUSD - Cost in USD
 * @param decimals - Number of decimal places (default: 6 for precision)
 * @returns Formatted cost string
 *
 * @example
 * ```typescript
 * formatCost(0.000225); // "$0.000225"
 * formatCost(1.5, 2);   // "$1.50"
 * ```
 */
export function formatCost(costUSD: number, decimals: number = 6): string {
  return `$${costUSD.toFixed(decimals)}`;
}

/**
 * Create token usage object from input and output counts
 *
 * @param inputTokens - Input token count
 * @param outputTokens - Output token count
 * @returns Token usage summary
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

/**
 * Estimate cost for a workflow before execution
 *
 * Useful for budget checking before running expensive workflows.
 * Uses average token estimates based on flow type.
 *
 * @param flowName - Name of the flow
 * @param modelName - AI model being used
 * @returns Estimated maximum cost in USD
 */
export function estimateMaxCost(flowName: string, modelName: string): number {
  // Conservative estimates for different flow types
  const ESTIMATES: Record<string, { input: number; output: number }> = {
    autoDispatchFlow: { input: 5000, output: 1000 },
    fraudDetectionFlow: { input: 2000, output: 500 },
    predictiveMaintenanceFlow: { input: 3000, output: 800 },
    managerAssistantFlow: { input: 1000, output: 2000 },
  };

  const estimate = ESTIMATES[flowName] || { input: 2000, output: 1000 };

  const cost = calculateTokenCost(
    modelName,
    estimate.input,
    estimate.output
  );

  // Multiply by 2 for safety margin
  return cost * 2;
}

/**
 * Calculate monthly period start and end timestamps
 *
 * @param currentDate - Current timestamp in milliseconds
 * @returns Object with start and end timestamps for current month
 */
export function getMonthlyPeriod(currentDate: number = Date.now()): {
  start: number;
  end: number;
} {
  const date = new Date(currentDate);

  const start = new Date(date.getFullYear(), date.getMonth(), 1).getTime();
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999).getTime();

  return { start, end };
}

/**
 * Calculate daily period start and end timestamps
 *
 * @param currentDate - Current timestamp in milliseconds
 * @returns Object with start and end timestamps for current day
 */
export function getDailyPeriod(currentDate: number = Date.now()): {
  start: number;
  end: number;
} {
  const date = new Date(currentDate);

  const start = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ).getTime();

  const end = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999
  ).getTime();

  return { start, end };
}
