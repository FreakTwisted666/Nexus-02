/**
 * NEXUS AI Pricing Constants
 *
 * Defines pricing for all supported AI models based on their token costs.
 * Prices are in USD per 1 million tokens.
 *
 * @module convex/cost_tracking/pricing
 */

/**
 * AI model pricing configuration
 */
export interface ModelPricing {
  inputCostPerMillion: number;
  outputCostPerMillion: number;
}

/**
 * Supported AI models and their pricing
 */
export const MODEL_PRICING: Record<string, ModelPricing> = {
  "gemini-2.0-flash": {
    inputCostPerMillion: 0.075,
    outputCostPerMillion: 0.30,
  },
  "gemini-1.5-pro": {
    inputCostPerMillion: 1.25,
    outputCostPerMillion: 5.00,
  },
  "gemini-1.5-flash": {
    inputCostPerMillion: 0.075,
    outputCostPerMillion: 0.30,
  },
  "gpt-4o": {
    inputCostPerMillion: 2.50,
    outputCostPerMillion: 10.00,
  },
  "gpt-4o-mini": {
    inputCostPerMillion: 0.15,
    outputCostPerMillion: 0.60,
  },
};

/**
 * Rate limit tiers (requests per day)
 */
export const RATE_LIMIT_TIERS = {
  free: 50,
  pro: 200,
  enterprise: 1000,
} as const;

/**
 * Budget alert thresholds
 */
export const BUDGET_ALERT_THRESHOLDS = {
  WARNING: 0.80, // 80% - warning alert
  CRITICAL: 0.95, // 95% - critical alert
  EXCEEDED: 1.00, // 100% - block execution
} as const;

/**
 * Type for subscription tier
 */
export type SubscriptionTier = keyof typeof RATE_LIMIT_TIERS;

/**
 * Get pricing for a specific model
 *
 * @param modelName - Name of the AI model
 * @returns Model pricing or throws error if model not found
 * @throws Error if model is not supported
 */
export function getModelPricing(modelName: string): ModelPricing {
  const pricing = MODEL_PRICING[modelName];

  if (!pricing) {
    throw new Error(
      `Unsupported model: ${modelName}. Supported models: ${Object.keys(MODEL_PRICING).join(", ")}`
    );
  }

  return pricing;
}

/**
 * Get daily rate limit for a subscription tier
 *
 * @param tier - Subscription tier (free, pro, enterprise)
 * @returns Daily request limit
 */
export function getRateLimitForTier(tier: SubscriptionTier): number {
  return RATE_LIMIT_TIERS[tier] || RATE_LIMIT_TIERS.free;
}

/**
 * Calculate cost in USD for token usage
 *
 * @param modelName - Name of the AI model
 * @param inputTokens - Number of input tokens used
 * @param outputTokens - Number of output tokens generated
 * @returns Total cost in USD
 */
export function calculateTokenCost(
  modelName: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = getModelPricing(modelName);

  const inputCost = (inputTokens / 1_000_000) * pricing.inputCostPerMillion;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputCostPerMillion;

  return inputCost + outputCost;
}
