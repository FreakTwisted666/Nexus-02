/**
 * NEXUS AI Budget Enforcement
 *
 * Validates AI workflow execution against monthly budget limits.
 * Blocks execution and creates alerts when budgets are exceeded.
 *
 * @module convex/cost_tracking/budget
 */

import { v } from "convex/values";

import { query, mutation } from "../_generated/server";

import { BUDGET_ALERT_THRESHOLDS } from "./pricing";
import { getMonthlyPeriod } from "./utils";

/**
 * Budget check result
 */
export interface BudgetCheck {
  allowed: boolean;
  budget: number;
  spent: number;
  remaining: number;
  percentageUsed: number;
  alertThreshold?: string;
  reason?: string;
}

/**
 * Check if a workflow execution is allowed based on budget
 *
 * Validates the estimated cost against remaining monthly budget.
 * Creates budget alerts at 80%, 95%, and 100% thresholds.
 *
 * @param companyId - Company ID
 * @param estimatedCost - Estimated cost of the workflow in USD
 * @returns Budget check result
 *
 * @example
 * ```typescript
 * const budget = await ctx.runQuery("cost_tracking:checkBudget", {
 *   companyId: user.companyId,
 *   estimatedCost: 0.01, // $0.01 estimated cost
 * });
 *
 * if (!budget.allowed) {
 *   throw new Error("Monthly AI budget exceeded. Please increase budget to continue.");
 * }
 *
 * if (budget.alertThreshold === "warning") {
 *   // Send notification to manager
 *   await sendBudgetAlert(budget);
 * }
 * ```
 */
export const checkBudget = query({
  args: {
    companyId: v.id("companies"),
    estimatedCost: v.number(),
  },
  handler: async (ctx, args): Promise<BudgetCheck> => {
    // Validate estimated cost
    if (args.estimatedCost < 0) {
      throw new Error("Estimated cost cannot be negative");
    }

    // Get company to find budget
    const company = await ctx.db.get(args.companyId);
    const monthlyBudget = company?.aiConfig?.monthlyBudget || 0;

    // If no budget is set, allow all requests
    if (monthlyBudget === 0) {
      return {
        allowed: true,
        budget: 0,
        spent: 0,
        remaining: 0,
        percentageUsed: 0,
      };
    }

    // Get monthly spend
    const { start: monthStart } = getMonthlyPeriod();

    const runs = await ctx.db
      .query("ai_workflow_runs")
      .withIndex("by_company", (q) =>
        q.eq("companyId", args.companyId).gte("timestamp", monthStart)
      )
      .collect();

    const totalSpent = runs.reduce((sum, run) => sum + run.costUSD, 0);
    const remaining = monthlyBudget - totalSpent;
    const percentageUsed: number = monthlyBudget > 0
      ? (totalSpent / monthlyBudget) * 100
      : 0;

    // Determine if execution is allowed
    const wouldExceedBudget = totalSpent + args.estimatedCost > monthlyBudget;
    const isAlreadyExceeded = totalSpent >= monthlyBudget;

    let allowed = true;
    let reason: string | undefined;
    let alertThreshold: string | undefined;

    if (isAlreadyExceeded) {
      allowed = false;
      alertThreshold = "exceeded";
      reason = `Monthly AI budget exceeded. Spent: $${totalSpent.toFixed(2)} of $${monthlyBudget.toFixed(2)}`;
    } else if (wouldExceedBudget) {
      allowed = false;
      alertThreshold = "exceeded";
      reason = `Estimated cost ($${args.estimatedCost.toFixed(6)}) would exceed remaining budget ($${remaining.toFixed(2)})`;
    } else if (percentageUsed >= BUDGET_ALERT_THRESHOLDS.CRITICAL) {
      alertThreshold = "critical";
      reason = `Budget at ${percentageUsed.toFixed(1)}%. Consider increasing budget or reducing AI usage.`;
    } else if (percentageUsed >= BUDGET_ALERT_THRESHOLDS.WARNING) {
      alertThreshold = "warning";
      // Still allowed, just a warning
    }

    return {
      allowed,
      budget: Number(monthlyBudget.toFixed(2)),
      spent: Number(totalSpent.toFixed(2)),
      remaining: Number(Math.max(0, remaining - args.estimatedCost).toFixed(2)),
      percentageUsed: Number(percentageUsed.toFixed(2)),
      alertThreshold,
      reason,
    };
  },
});

/**
 * Check and create budget alert if needed
 *
 * Automatically creates exception entries when budget thresholds are crossed.
 * Call this after each workflow execution to monitor budget status.
 *
 * @param companyId - Company ID
 * @returns Budget status with any alerts created
 */
export const checkAndAlertBudget = mutation({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const { start: monthStart } = getMonthlyPeriod();

    // Get company budget
    const company = await ctx.db.get(args.companyId);
    const monthlyBudget = company?.aiConfig?.monthlyBudget || 0;

    if (monthlyBudget === 0) {
      return { alertCreated: false, reason: "No budget set" };
    }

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

    // Check if we need to create alerts
    let alertCreated = false;
    let alertType: string | undefined;

    if (percentageUsed >= BUDGET_ALERT_THRESHOLDS.EXCEEDED) {
      alertType = "exceeded";
    } else if (percentageUsed >= BUDGET_ALERT_THRESHOLDS.CRITICAL) {
      alertType = "critical";
    } else if (percentageUsed >= BUDGET_ALERT_THRESHOLDS.WARNING) {
      alertType = "warning";
    }

    // Check if we've already created an alert for this threshold today
    if (alertType) {
      const { start: dayStart } = getMonthlyPeriod();

      const existingAlerts = await ctx.db
        .query("exceptions")
        .withIndex("by_company_resolved", (q) =>
          q.eq("companyId", args.companyId).eq("resolved", false)
        )
        .filter((q) =>
          q.eq(q.field("type"), "budget_exceeded") && q.gte(q.field("createdAt"), dayStart)
        )
        .collect();

      const hasSimilarAlert = existingAlerts.some((alert) => {
        const thresholdPercent = alert.evidence?.metadata?.thresholdPercent;
        return thresholdPercent >= percentageUsed - 5 && thresholdPercent <= percentageUsed + 5;
      });

      if (!hasSimilarAlert) {
        // Create budget alert
        await ctx.db.insert("exceptions", {
          companyId: args.companyId,
          type: "budget_exceeded",
          severity: alertType === "exceeded" ? "critical" : alertType === "critical" ? "high" : "medium",
          resolved: false,
          relatedEntityType: "company",
          relatedEntityId: args.companyId,
          detectedByAI: false,
          description: `AI budget threshold exceeded: ${percentageUsed.toFixed(1)}% of monthly budget used. ` +
            `Current spend: $${totalSpent.toFixed(2)} of $${monthlyBudget.toFixed(2)}`,
          evidence: {
            metadata: {
              thresholdPercent: Number(percentageUsed.toFixed(2)),
              currentSpend: Number(totalSpent.toFixed(2)),
              monthlyBudget: Number(monthlyBudget.toFixed(2)),
              exceededAt: Date.now(),
            },
          },
          createdAt: Date.now(),
        });

        alertCreated = true;
      }
    }

    return {
      alertCreated,
      alertType,
      percentageUsed: Number(percentageUsed.toFixed(2)),
      spent: Number(totalSpent.toFixed(2)),
      budget: Number(monthlyBudget.toFixed(2)),
    };
  },
});

/**
 * Get budget projections
 *
 * Estimates when the monthly budget will be exhausted based on current usage patterns.
 *
 * @param companyId - Company ID
 * @returns Budget projection data
 */
export const getBudgetProjection = query({
  args: {
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const { start: monthStart, end: monthEnd } = getMonthlyPeriod();

    // Get company budget
    const company = await ctx.db.get(args.companyId);
    const monthlyBudget = company?.aiConfig?.monthlyBudget || 0;

    if (monthlyBudget === 0) {
      return {
        hasBudget: false,
        projection: null,
      };
    }

    // Get all workflow runs for the month
    const runs = await ctx.db
      .query("ai_workflow_runs")
      .withIndex("by_company", (q) =>
        q.eq("companyId", args.companyId).gte("timestamp", monthStart)
      )
      .collect();

    if (runs.length === 0) {
      return {
        hasBudget: true,
        budget: monthlyBudget,
        spent: 0,
        projection: null,
        reason: "No usage data yet",
      };
    }

    const totalSpent = runs.reduce((sum, run) => sum + run.costUSD, 0);
    const daysInMonth = new Date(monthEnd).getDate();
    const currentDay = new Date().getDate();
    const daysRemaining = daysInMonth - currentDay;

    // Calculate daily average spend
    const dailyAvgSpend = totalSpent / currentDay;

    // Project month-end spend
    const projectedSpend = dailyAvgSpend * daysInMonth;
    const projectedOverspend = Math.max(0, projectedSpend - monthlyBudget);

    // Estimate budget exhaustion date
    const remainingBudget = monthlyBudget - totalSpent;
    const daysUntilExhaustion = remainingBudget / dailyAvgSpend;
    const exhaustionDate = daysUntilExhaustion > 0
      ? new Date(Date.now() + daysUntilExhaustion * 24 * 60 * 60 * 1000)
      : new Date(); // Already exhausted

    const willExceedBudget = projectedSpend > monthlyBudget;

    return {
      hasBudget: true,
      budget: Number(monthlyBudget.toFixed(2)),
      spent: Number(totalSpent.toFixed(2)),
      remaining: Number(remainingBudget.toFixed(2)),
      projection: {
        dailyAvgSpend: Number(dailyAvgSpend.toFixed(6)),
        projectedMonthEndSpend: Number(projectedSpend.toFixed(2)),
        projectedOverspend: Number(projectedOverspend.toFixed(2)),
        willExceedBudget,
        daysUntilExhaustion: Math.max(0, Math.round(daysUntilExhaustion)),
        estimatedExhaustionDate: exhaustionDate.toISOString(),
        daysRemaining,
        recommendedDailyBudget: Number((monthlyBudget / daysInMonth).toFixed(6)),
      },
    };
  },
});
