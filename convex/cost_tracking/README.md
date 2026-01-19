# NEXUS AI Cost Tracking & Rate Limiting

Comprehensive cost management system for AI workflow execution in the NEXUS Fleet Management Platform.

## Overview

This module provides:
- **Cost Calculation**: Accurate token-to-cost conversion for all supported AI models
- **Rate Limiting**: Per-company request quotas based on subscription tier
- **Budget Enforcement**: Monthly spending limits with automatic blocking
- **Usage Analytics**: Detailed cost breakdowns and projections
- **Alert System**: Automated notifications at budget thresholds

## Features

### 1. Cost Tracking

- **Model Pricing**: Supports Gemini 2.0 Flash, Gemini 1.5 Pro/Flash, GPT-4o, GPT-4o Mini
- **Token Calculation**: Accurate cost breakdown for input/output tokens
- **Usage Logging**: Complete audit trail of all AI workflow executions
- **Analytics**: Cost summaries by flow type, model, and time period

### 2. Rate Limiting

| Tier      | Daily Limit | Use Case                     |
|-----------|-------------|------------------------------|
| Free      | 50/day      | Testing & development        |
| Pro       | 200/day     | Small fleets (< 20 drivers)  |
| Enterprise| 1000/day    | Large fleets (20+ drivers)   |

### 3. Budget Enforcement

- **Monthly Budgets**: Set spending limits per company
- **Threshold Alerts**:
  - 80% → Warning notification
  - 95% → Critical alert
  - 100% → Block execution
- **Projections**: Estimate budget exhaustion date based on usage patterns

## Installation

The module is automatically available in the Convex backend at `convex/cost_tracking/`.

## Quick Start

### 1. Before Workflow Execution

```typescript
import { checkExecutionAllowed } from "./cost_tracking";

// Check if execution is allowed
const check = await checkExecutionAllowed(ctx, {
  companyId: user.companyId,
  tier: "pro",
  flowName: "autoDispatchFlow",
  modelName: "gemini-2.0-flash",
});

if (!check.allowed) {
  throw new Error(check.reason);
}

// Proceed with workflow execution
```

### 2. After Workflow Execution

```typescript
import { logWorkflowExecution } from "./cost_tracking";

// Log the execution with cost
const workflowRunId = await logWorkflowExecution(ctx, {
  companyId: user.companyId,
  flowName: "autoDispatchFlow",
  model: "gemini-2.0-flash",
  input: { shipments: [...] },
  output: { recommendations: [...] },
  inputTokens: 1500,
  outputTokens: 800,
  latencyMs: Date.now() - startTime,
  status: "success",
  traceId: flowContext.traceId,
  triggeredBy: user.userId,
});
```

### 3. Monitor Costs

```typescript
import { getCostDashboard } from "./cost_tracking";

// Get comprehensive cost dashboard
const dashboard = await getCostDashboard(ctx, user.companyId);

console.log(`Monthly spend: $${dashboard.summary.monthly.totalCostUSD}`);
console.log(`Budget remaining: $${dashboard.budgetStatus.remaining}`);
console.log(`Rate limit remaining: ${dashboard.rateLimitStats.today.remaining}`);
```

## API Reference

### Cost Calculation

#### `calculateAICost(modelName, inputTokens, outputTokens)`

Calculate cost in USD for token usage.

```typescript
const cost = calculateAICost("gemini-2.0-flash", 1000, 500);
// Returns: { inputCost: 0.000075, outputCost: 0.000150, totalCost: 0.000225, currency: "USD" }
```

#### `estimateMaxCost(flowName, modelName)`

Estimate maximum cost for a workflow before execution.

```typescript
const maxCost = estimateMaxCost("autoDispatchFlow", "gemini-2.0-flash");
// Returns: 0.00045 (estimated maximum cost in USD)
```

### Rate Limiting

#### `checkRateLimit(args)`

Check if company has remaining request quota.

```typescript
const limit = await ctx.runQuery("cost_tracking:checkRateLimit", {
  companyId: "comp_abc123",
  tier: "pro",
});

// Returns: { allowed: true, remaining: 195, limit: 200, resetTime: 1704067200000 }
```

### Budget Management

#### `checkBudget(args)`

Validate estimated cost against monthly budget.

```typescript
const budget = await ctx.runQuery("cost_tracking:checkBudget", {
  companyId: "comp_abc123",
  estimatedCost: 0.01,
});

// Returns: { allowed: true, budget: 100, spent: 25.50, remaining: 74.50, percentageUsed: 25.5 }
```

#### `updateBudget(args)`

Update company monthly budget (admin only).

```typescript
await ctx.runMutation("cost_tracking:updateBudget", {
  companyId: "comp_abc123",
  monthlyBudget: 200.00, // $200/month
});
```

### Analytics

#### `getCostSummary(args)`

Get comprehensive cost breakdown for current month.

```typescript
const summary = await ctx.runQuery("cost_tracking:getCostSummary", {
  companyId: "comp_abc123",
});

// Returns: { monthly: { totalCostUSD, requestCount, costsByFlow, costsByModel }, ... }
```

#### `getCostByFlow(args)`

Get cost breakdown by flow type.

```typescript
const byFlow = await ctx.runQuery("cost_tracking:getCostByFlow", {
  companyId: "comp_abc123",
});

// Returns: { costsByFlow: { autoDispatchFlow: { requestCount, totalCostUSD, ... }, ... } }
```

#### `getMonthlyCost(args)`

Get daily cost trend for current month.

```typescript
const trend = await ctx.runQuery("cost_tracking:getMonthlyCost", {
  companyId: "comp_abc123",
});

// Returns: { dailyTrend: [{ date: "2025-01-01", cost: 0.50, requests: 25 }, ...] }
```

#### `getBudgetProjection(args)`

Estimate when monthly budget will be exhausted.

```typescript
const projection = await ctx.runQuery("cost_tracking:getBudgetProjection", {
  companyId: "comp_abc123",
});

// Returns: { projection: { dailyAvgSpend, projectedMonthEndSpend, willExceedBudget, daysUntilExhaustion, ... } }
```

## Pricing Models

| Model            | Input (per 1M) | Output (per 1M) | Best For                     |
|------------------|----------------|-----------------|------------------------------|
| gemini-2.0-flash | $0.075         | $0.30           | Fast dispatch, real-time     |
| gemini-1.5-pro   | $1.25          | $5.00           | Complex reasoning            |
| gemini-1.5-flash | $0.075         | $0.30           | Balanced speed/cost          |
| gpt-4o           | $2.50          | $10.00          | Premium quality (fallback)   |
| gpt-4o-mini      | $0.15          | $0.60           | Cost optimization (fallback) |

## Integration Examples

### Genkit Flow Integration

```typescript
// convex/ai/flows/autoDispatch.ts
import { checkExecutionAllowed, logWorkflowExecution } from "../cost_tracking";

export const autoDispatchFlow = ai.defineFlow(
  {
    name: "autoDispatchFlow",
    inputSchema: z.object({ companyId: z.string(), shipments: z.array(...) }),
    outputSchema: z.object({ recommendations: z.array(...) }),
  },
  async (input, flowContext) => {
    // Check rate limit and budget
    const check = await checkExecutionAllowed(flowContext, {
      companyId: input.companyId,
      tier: "pro",
      flowName: "autoDispatchFlow",
      modelName: "gemini-2.0-flash",
    });

    if (!check.allowed) {
      throw new Error(check.reason);
    }

    // Execute AI logic
    const result = await ai.prompt("dispatch-prompt")({ ... });

    // Log execution with cost
    await logWorkflowExecution(flowContext, {
      companyId: input.companyId,
      flowName: "autoDispatchFlow",
      model: "gemini-2.0-flash",
      input: { shipmentCount: input.shipments.length },
      output: result.output,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      latencyMs: result.latency,
      status: "success",
      traceId: flowContext.traceId,
      triggeredBy: flowContext.userId,
    });

    return result.output;
  }
);
```

### React Client Dashboard

```typescript
// apps/manager/screens/CostDashboardScreen.tsx
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export function CostDashboardScreen({ companyId }: { companyId: string }) {
  const summary = useQuery(api.cost_tracking.getCostSummary, { companyId });
  const budgetStatus = useQuery(api.cost_tracking.getBudgetStatus, { companyId });
  const recentRuns = useQuery(api.cost_tracking.getRecentRuns, { companyId, limit: 20 });

  if (!summary || !budgetStatus) return <Loading />;

  return (
    <ScrollView>
      <BudgetCard
        spent={budgetStatus.spent}
        budget={budgetStatus.monthlyBudget}
        percentage={budgetStatus.percentageUsed}
        alertLevel={budgetStatus.alertLevel}
      />

      <MonthlySummary
        totalCost={summary.monthly.totalCostUSD}
        requestCount={summary.monthly.requestCount}
        avgCost={summary.monthly.avgCostPerRequest}
      />

      <CostByFlow costsByFlow={summary.monthly.costsByFlow} />

      <RecentExecutions runs={recentRuns} />
    </ScrollView>
  );
}
```

## Error Handling

### Rate Limit Exceeded

```typescript
try {
  const result = await runWorkflow();
} catch (error) {
  if (error.message.includes("rate limit")) {
    // Show user-friendly message
    Alert.alert(
      "Rate Limit Exceeded",
      "You've reached your daily AI request limit. Please upgrade your plan or wait until tomorrow."
    );
  }
}
```

### Budget Exceeded

```typescript
try {
  const result = await runWorkflow();
} catch (error) {
  if (error.message.includes("budget")) {
    // Show budget exceeded message
    Alert.alert(
      "Budget Exceeded",
      "Monthly AI budget has been reached. Please increase your budget in settings to continue."
    );
  }
}
```

## Best Practices

1. **Always check limits before execution**
   ```typescript
   const check = await checkExecutionAllowed(ctx, options);
   if (!check.allowed) throw new Error(check.reason);
   ```

2. **Log all executions (including failures)**
   ```typescript
   try {
     const result = await runWorkflow();
     await logWorkflowExecution(ctx, { status: "success", ... });
   } catch (error) {
     await logWorkflowExecution(ctx, { status: "error", errorMessage: error.message, ... });
     throw error;
   }
   ```

3. **Use cost-based routing for budget conservation**
   ```typescript
   const modelSelection = await selectModelByBudget(ctx, companyId, flowName);
   const model = modelSelection.model; // Automatically downgrades if budget is low
   ```

4. **Monitor budgets proactively**
   ```typescript
   const projection = await ctx.runQuery("cost_tracking:getBudgetProjection", { companyId });
   if (projection.projection?.willExceedBudget) {
     await notifyManager(companyId, {
       message: `Budget will be exhausted in ${projection.projection.daysUntilExhaustion} days`,
     });
   }
   ```

5. **Set appropriate budgets for each tier**
   - Free: $10/month (≈133K requests with gemini-2.0-flash)
   - Pro: $100/month (≈1.33M requests)
   - Enterprise: $1000/month (≈13.3M requests)

## Testing

```typescript
// Test cost calculation
import { calculateAICost } from "../cost_tracking";

const cost = calculateAICost("gemini-2.0-flash", 1000, 500);
expect(cost.totalCost).toBe(0.000225);
expect(cost.inputCost).toBe(0.000075);
expect(cost.outputCost).toBe(0.000150);

// Test rate limiting
const limit = await ctx.runQuery("cost_tracking:checkRateLimit", {
  companyId: testCompanyId,
  tier: "free",
});
expect(limit.limit).toBe(50);

// Test budget enforcement
const budget = await ctx.runQuery("cost_tracking:checkBudget", {
  companyId: testCompanyId,
  estimatedCost: 0.01,
});
expect(budget.allowed).toBe(true);
```

## Troubleshooting

### Issue: Cost calculations seem incorrect

**Solution**: Verify token counts are accurate:
```typescript
console.log(`Input: ${tokens.input}, Output: ${tokens.output}`);
const cost = calculateAICost(model, tokens.input, tokens.output);
console.log(`Cost: ${cost.totalCost} USD`);
```

### Issue: Rate limits blocking legitimate requests

**Solution**: Check tier configuration:
```typescript
const stats = await ctx.runQuery("cost_tracking:getRateLimitStats", {
  companyId,
  tier: "pro",
});
console.log(`Daily limit: ${stats.dailyLimit}, Used: ${stats.today.usage}`);
```

### Issue: Budget alerts not triggering

**Solution**: Ensure budget is set and alerts are enabled:
```typescript
const status = await ctx.runQuery("cost_tracking:getBudgetStatus", {
  companyId,
});
console.log(`Budget: $${status.monthlyBudget}, Alert level: ${status.alertLevel}`);
```

## License

MIT License - part of the NEXUS Fleet Management Platform.
