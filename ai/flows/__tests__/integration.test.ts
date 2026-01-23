import { describe, it, expect, vi, beforeEach } from 'vitest';

// Sprint requirement: mock Genkit core
vi.mock('@genkit-ai/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@genkit-ai/core')>();
  return actual;
});

// Extend the ai mock with runTool
type MockedAi = {
  defineFlow: ReturnType<typeof vi.fn>;
  runTool: ReturnType<typeof vi.fn>;
  [key: string]: unknown;
};

vi.mock('../../genkit.config', () => ({
  ai: {
    defineFlow: vi.fn((_: unknown, handler: unknown) => handler),
    runTool: vi.fn(),
  } as MockedAi,
}));

vi.mock('../../rag/trafficPatterns', () => ({
  getTrafficPatterns: vi.fn(),
}));

import { ai } from '../../genkit.config';
const mockedAi = ai as unknown as MockedAi;
import { executeWithCostTracking } from '../../monitoring/costTracking';
import { getTrafficPatterns } from '../../rag/trafficPatterns';
import { routeOptimizationFlow } from '../routeOptimization';

describe('AI Integration (T030-T033)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('runs routeOptimizationFlow inside cost tracking wrapper', async () => {
    const startTime = Date.now();

    mockedAi.runTool
      .mockResolvedValueOnce([
        { id: 'ship_1', lat: 14.55, lng: 121.02, priority: 'urgent' },
        { id: 'ship_2', lat: 14.58, lng: 121.00, priority: 'medium' },
      ])
      .mockResolvedValueOnce({ currentLocation: { lat: 14.60, lng: 120.98 } });

    (getTrafficPatterns as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      congestionLevel: 'moderate',
      area: 'C5',
    });

    const context = {
      runQuery: vi.fn().mockResolvedValue({ totalSpend: 0 }),
      runMutation: vi.fn().mockResolvedValue('run_integration_1'),
      traceId: 'trace_integration_1',
      userId: 'user_integration',
    };

    const flowInput = {
      driverId: 'driver_1',
      shipmentIds: ['ship_1', 'ship_2'],
      startTime,
    };

    const result = await executeWithCostTracking(
      context,
      {
        companyId: 'comp_1',
        flowName: 'routeOptimizationFlow',
        model: 'gemini-2.0-flash',
        triggeredBy: 'user_integration',
        enableBudgetCheck: false,
      },
      async () => ({
        output: await routeOptimizationFlow(flowInput),
        inputTokens: 200,
        outputTokens: 100,
      })
    );

    expect(result.output.optimizedOrder).toHaveLength(2);
    expect(result.costTracking.workflowRunId).toBe('run_integration_1');
    expect(context.runMutation).toHaveBeenCalledWith(
      'cost_tracking:createWorkflowRun',
      expect.objectContaining({ flowName: 'routeOptimizationFlow', status: 'success' })
    );
  });

  it('logs an error run when routeOptimizationFlow throws', async () => {
    const startTime = Date.now();

    mockedAi.runTool
      .mockResolvedValueOnce([{ id: 'ship_1', lat: 14.55, lng: 121.02, priority: 'high' }])
      .mockResolvedValueOnce({ currentLocation: null });

    const context = {
      runQuery: vi.fn(),
      runMutation: vi.fn().mockResolvedValue('run_integration_err'),
      traceId: 'trace_integration_err',
      userId: 'user_integration',
    };

    await expect(
      executeWithCostTracking(
        context,
        {
          companyId: 'comp_1',
          flowName: 'routeOptimizationFlow',
          model: 'gemini-2.0-flash',
          triggeredBy: 'user_integration',
          enableBudgetCheck: false,
        },
        async () => ({
          output: await routeOptimizationFlow({
            driverId: 'driver_1',
            shipmentIds: ['ship_1'],
            startTime,
          }),
        })
      )
    ).rejects.toThrow(/start location/i);

    expect(context.runMutation).toHaveBeenCalledWith(
      'cost_tracking:createWorkflowRun',
      expect.objectContaining({ flowName: 'routeOptimizationFlow', status: 'error' })
    );
  });
});

