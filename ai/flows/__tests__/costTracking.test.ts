import { describe, it, expect, vi, beforeEach } from 'vitest';

// Sprint requirement: mock Genkit core
vi.mock('@genkit-ai/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@genkit-ai/core')>();
  return actual;
});

import {
  calculateCost,
  checkBudgetAllowed,
  createTokenUsage,
  estimateMaxCost,
  executeWithCostTracking,
  getBudgetStatus,
  shouldSendBudgetAlert,
  validateTokenCounts,
} from '../../monitoring/costTracking';

describe('Cost Tracking & Monitoring (T027)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calculates cost using model pricing', () => {
    const cost = calculateCost('gemini-2.0-flash', 1_000_000, 1_000_000);
    expect(cost.inputCost).toBeCloseTo(0.075, 8);
    expect(cost.outputCost).toBeCloseTo(0.3, 8);
    expect(cost.totalCost).toBeCloseTo(0.375, 8);
    expect(cost.currency).toBe('USD');
  });

  it('validates token counts (rejects negatives and both-zero)', () => {
    expect(() => validateTokenCounts(-1, 0)).toThrow(/negative/i);
    expect(() => validateTokenCounts(0, 0)).toThrow(/greater than zero/i);
    expect(() => validateTokenCounts(1, 0)).not.toThrow();
  });

  it('computes budget status and alerting logic', () => {
    const ok = getBudgetStatus(10, 100);
    expect(ok.alertLevel).toBe('ok');

    const warning = getBudgetStatus(80, 100);
    expect(warning.alertLevel).toBe('warning');
    expect(shouldSendBudgetAlert(warning, 'ok')).toBe(true);
    expect(shouldSendBudgetAlert(warning, 'warning')).toBe(false);

    const exceeded = getBudgetStatus(100, 100);
    expect(exceeded.alertLevel).toBe('exceeded');
    expect(checkBudgetAllowed(exceeded, 0.01).allowed).toBe(false);
  });

  it('estimates max cost with a safety margin', () => {
    const estimate = estimateMaxCost('autoDispatchFlow', 'gemini-2.0-flash');
    expect(estimate).toBeGreaterThan(0);
  });

  it('executes a flow and logs a successful workflow run', async () => {
    const context = {
      runQuery: vi
        .fn()
        .mockResolvedValueOnce({ totalSpend: 10 }) // cost_tracking:getCurrentMonthSpend
        .mockResolvedValueOnce({ aiConfig: { monthlyBudget: 100 } }), // companies:get
      runMutation: vi.fn().mockResolvedValue('run_123'),
      traceId: 'trace_test',
      userId: 'user_test',
    };

    const result = await executeWithCostTracking(
      context,
      {
        companyId: 'comp_1',
        flowName: 'autoDispatchFlow',
        model: 'gemini-2.0-flash',
        triggeredBy: 'user_test',
        enableBudgetCheck: true,
      },
      async () => ({
        output: { ok: true },
        inputTokens: 1000,
        outputTokens: 500,
      })
    );

    expect(result.output).toEqual({ ok: true });
    expect(result.costTracking.workflowRunId).toBe('run_123');
    expect(result.costTracking.tokenUsage).toEqual(createTokenUsage(1000, 500));
    expect(context.runMutation).toHaveBeenCalledWith(
      'cost_tracking:createWorkflowRun',
      expect.objectContaining({
        companyId: 'comp_1',
        flowName: 'autoDispatchFlow',
        status: 'success',
        traceId: 'trace_test',
        triggeredBy: 'user_test',
      })
    );
  });

  it('blocks execution when budget would be exceeded and logs an error run', async () => {
    const context = {
      runQuery: vi
        .fn()
        .mockResolvedValueOnce({ totalSpend: 100 }) // current spend
        .mockResolvedValueOnce({ aiConfig: { monthlyBudget: 100 } }), // budget
      runMutation: vi.fn().mockResolvedValue('run_err'),
      traceId: 'trace_blocked',
      userId: 'user_test',
    };

    await expect(
      executeWithCostTracking(
        context,
        {
          companyId: 'comp_1',
          flowName: 'autoDispatchFlow',
          model: 'gemini-2.0-flash',
          triggeredBy: 'user_test',
          enableBudgetCheck: true,
          estimatedCost: 0.01,
        },
        async () => ({ output: { ok: true } })
      )
    ).rejects.toThrow(/budget/i);

    expect(context.runMutation).toHaveBeenCalledWith(
      'cost_tracking:createWorkflowRun',
      expect.objectContaining({
        companyId: 'comp_1',
        flowName: 'autoDispatchFlow',
        status: 'error',
        traceId: 'trace_blocked',
      })
    );
  });
});

