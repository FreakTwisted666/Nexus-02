/**
 * NEXUS Cost Tracking Type Definitions
 *
 * Shared types for cost tracking, budget management, and analytics.
 * These types are used across Convex functions and AI monitoring modules.
 *
 * @module convex/cost_tracking/types
 */

/**
 * Token usage breakdown for a single AI workflow execution
 */
export interface TokenUsage {
  /** Input (prompt) tokens */
  input: number;
  /** Output (completion) tokens */
  output: number;
  /** Total tokens (input + output) */
  total: number;
}

/**
 * Cost breakdown in USD for a workflow execution
 */
export interface CostBreakdown {
  /** Cost for input tokens in USD */
  inputCost: number;
  /** Cost for output tokens in USD */
  outputCost: number;
  /** Total cost in USD */
  totalCost: number;
  /** Currency code (always USD) */
  currency: 'USD';
}

/**
 * Budget status for a company
 */
export interface BudgetStatus {
  /** Monthly budget limit in USD */
  monthlyBudget: number;
  /** Current month's spend in USD */
  currentSpend: number;
  /** Remaining budget in USD */
  remaining: number;
  /** Percentage of budget used (0-100) */
  percentageUsed: number;
  /** Current alert level */
  alertLevel: 'ok' | 'warning' | 'critical' | 'exceeded';
}

/**
 * Rate limit status for a company
 */
export interface RateLimitStatus {
  /** Whether request is allowed */
  allowed: boolean;
  /** Remaining requests in current window */
  remaining: number;
  /** Total requests allowed for tier */
  limit: number;
  /** Timestamp when limit resets */
  resetTime: number;
  /** Reason if not allowed */
  reason?: string;
}

/**
 * Cost summary for a time period (monthly or daily)
 */
export interface CostSummary {
  /** Total cost in USD */
  totalCostUSD: number;
  /** Total tokens used */
  totalTokens: number;
  /** Number of requests */
  requestCount: number;
  /** Average cost per request in USD */
  avgCostPerRequest: number;
  /** Average tokens per request */
  avgTokensPerRequest?: number;
}

/**
 * Cost breakdown by flow name
 */
export interface FlowCostBreakdown {
  /** Flow name (e.g., "autoDispatchFlow") */
  flowName: string;
  /** Number of requests */
  requestCount: number;
  /** Total cost in USD */
  totalCostUSD: number;
  /** Total tokens used */
  totalTokens: number;
  /** Average latency in milliseconds */
  avgLatencyMs: number;
  /** Success rate percentage */
  successRate?: number;
  /** Average input tokens */
  avgInputTokens?: number;
  /** Average output tokens */
  avgOutputTokens?: number;
}

/**
 * Cost breakdown by AI model
 */
export interface ModelCostBreakdown {
  /** Model name (e.g., "gemini-2.0-flash") */
  model: string;
  /** Number of requests */
  requestCount: number;
  /** Total cost in USD */
  totalCostUSD: number;
  /** Total tokens used */
  totalTokens: number;
}

/**
 * Budget projection data
 */
export interface BudgetProjection {
  /** Average daily spend in USD */
  dailyAvgSpend: number;
  /** Projected month-end spend in USD */
  projectedMonthEndSpend: number;
  /** Projected overspend in USD */
  projectedOverspend: number;
  /** Whether budget will be exceeded */
  willExceedBudget: boolean;
  /** Days until budget exhaustion */
  daysUntilExhaustion: number;
  /** Estimated exhaustion date (ISO string) */
  estimatedExhaustionDate: string;
  /** Days remaining in month */
  daysRemaining: number;
  /** Recommended daily budget in USD */
  recommendedDailyBudget: number;
}

/**
 * Cost tracking dashboard data
 */
export interface CostDashboard {
  /** Cost summary */
  summary: {
    monthly: CostSummary;
    daily: CostSummary;
    budget: BudgetStatus;
    period: {
      monthStart: number;
      monthEnd: number;
      dayStart: number;
      dayEnd: number;
    };
  };
  /** Budget status */
  budgetStatus: BudgetStatus;
  /** Rate limit statistics */
  rateLimitStats: {
    tier: string;
    dailyLimit: number;
    today: {
      usage: number;
      remaining: number;
      percentageUsed: number;
    };
    weekly: {
      avgDailyUsage: number;
      totalRequests: number;
      daysWithData: number;
      dailyBreakdown: Record<string, number>;
    };
    resetTime: number;
  };
  /** Recent workflow runs */
  recentRuns: Array<{
    _id: string;
    flowName: string;
    model: string;
    tokensUsed: TokenUsage;
    costUSD: number;
    latencyMs: number;
    status: string;
    timestamp: number;
  }>;
  /** Budget projection */
  projection: {
    hasBudget: boolean;
    budget?: number;
    spent?: number;
    remaining?: number;
    projection?: BudgetProjection | null;
    reason?: string;
  };
}

/**
 * AI workflow run log entry
 */
export interface WorkflowRunLog {
  /** Run ID */
  _id: string;
  /** Company ID */
  companyId: string;
  /** Flow name */
  flowName: string;
  /** Model used */
  model: string;
  /** Input data */
  input: Record<string, unknown>;
  /** Output data */
  output: Record<string, unknown>;
  /** Token usage */
  tokensUsed: TokenUsage;
  /** Cost in USD */
  costUSD: number;
  /** Latency in milliseconds */
  latencyMs: number;
  /** Status */
  status: 'success' | 'error';
  /** Trace ID */
  traceId: string;
  /** User who triggered */
  triggeredBy: string;
  /** Timestamp */
  timestamp: number;
  /** Error message if failed */
  errorMessage?: string;
}

/**
 * Budget alert threshold
 */
export interface BudgetAlertThreshold {
  /** Warning threshold (0-1) */
  WARNING: number;
  /** Critical threshold (0-1) */
  CRITICAL: number;
  /** Exceeded threshold (0-1) */
  EXCEEDED: number;
}

/**
 * Subscription tier configuration
 */
export interface SubscriptionTierConfig {
  /** Free tier */
  free: number;
  /** Pro tier */
  pro: number;
  /** Enterprise tier */
  enterprise: number;
}

/**
 * Model pricing configuration
 */
export interface ModelPricing {
  /** Cost per 1M input tokens in USD */
  inputCostPerMillion: number;
  /** Cost per 1M output tokens in USD */
  outputCostPerMillion: number;
}

/**
 * Cost comparison between two periods
 */
export interface CostComparison {
  /** First period data */
  period1: {
    start: number;
    end: number;
    totalCostUSD: number;
    totalTokens: number;
    totalRequests: number;
  };
  /** Second period data */
  period2: {
    start: number;
    end: number;
    totalCostUSD: number;
    totalTokens: number;
    totalRequests: number;
  };
  /** Comparison metrics */
  comparison: {
    costChange: number;
    tokenChange: number;
    requestChange: number;
  };
}

/**
 * Subscription tier type
 */
export type SubscriptionTier = 'free' | 'pro' | 'enterprise';
