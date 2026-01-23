import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

import { calculateGeminiCost } from '../lib/utils';

import { createMockGenkitAi, installGenkitConfigMocks } from './mocks/genkit';

const trafficToolMock = {
  getTrafficPatterns: vi.fn().mockResolvedValue({
    summary: 'Mock traffic',
    locations: [],
    optimalWindows: [],
    alternatives: [],
    alerts: [],
  }),
};

describe('autoDispatchFlow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-18T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
  });

  it('validates inputs with AutoDispatchInputSchema', async () => {
    const mockAi = createMockGenkitAi();
    installGenkitConfigMocks(mockAi);
    vi.doMock('../tools/trafficTools', () => trafficToolMock);

    const { AutoDispatchInputSchema } = await import('../flows/autoDispatch');

    expect(AutoDispatchInputSchema.safeParse({ companyId: 'comp_123' }).success).toBe(true);
    expect(AutoDispatchInputSchema.safeParse({ companyId: '' }).success).toBe(false);
    expect(
      AutoDispatchInputSchema.safeParse({ companyId: 'comp_123', timeWindow: 'invalid-format' })
        .success
    ).toBe(false);
    expect(
      AutoDispatchInputSchema.safeParse({ companyId: 'comp_123', maxRecommendations: -1 }).success
    ).toBe(false);
  });

  it('returns recommendations for mocked shipments and drivers (happy path)', async () => {
    const mockAi = createMockGenkitAi();
    installGenkitConfigMocks(mockAi);
    vi.doMock('../tools/trafficTools', () => trafficToolMock);

    const { autoDispatchFlow, AutoDispatchOutputSchema } = await import('../flows/autoDispatch');

    const now = Date.now();
    const shipment = {
      _id: 'ship_1',
      priority: 'high',
      pickup: {
        address: '123 Main St, Manila',
        coordinates: { lat: 14.5995, lng: 120.9842 },
        timeWindow: { start: now, end: now + 60 * 60 * 1000 },
      },
      delivery: {
        address: '456 Oak Ave, Makati',
        coordinates: { lat: 14.5547, lng: 121.0244 },
        timeWindow: { start: now, end: now + 3 * 60 * 60 * 1000 },
      },
      package: {
        weight: 5,
        dimensions: { l: 30, w: 20, h: 10 },
        description: 'Test package',
      },
      createdAt: now - 60 * 1000,
    };

    const driver = {
      _id: 'driver_1',
      name: 'Driver One',
      status: 'available',
      currentLocation: { lat: 14.6005, lng: 120.9852, timestamp: now },
      assignedVehicle: {
        type: 'motorcycle',
        capacity: { weight: 20, volume: 100_000, parcels: 10 },
      },
      performanceMetrics: { completionRate: 0.95, avgDeliveryTime: 35, fraudIncidents: 0 },
    };

    const flowContext = {
      runQuery: vi
        .fn()
        .mockResolvedValueOnce([shipment]) // shipments:listUnassigned
        .mockResolvedValueOnce([driver]), // drivers:listActive
      runMutation: vi.fn().mockResolvedValue(undefined),
      traceId: 'trace_test',
      userId: 'user_test',
    };

    const result = await autoDispatchFlow(
      { companyId: 'comp_123', timeWindow: '2 hours', maxRecommendations: 1, optimizationGoals: ['minimize_time'] },
      flowContext as any
    );

    expect(AutoDispatchOutputSchema.safeParse(result).success).toBe(true);
    expect(result.recommendations).toHaveLength(1);
    expect(result.recommendations[0]).toMatchObject({
      shipmentId: 'ship_1',
      driverId: 'driver_1',
      driverName: 'Driver One',
    });
  });

  it('logs cost + token estimates to ai_workflow_runs', async () => {
    const mockAi = createMockGenkitAi();
    installGenkitConfigMocks(mockAi);
    vi.doMock('../tools/trafficTools', () => trafficToolMock);

    const { autoDispatchFlow } = await import('../flows/autoDispatch');

    const now = Date.now();
    const shipments = Array.from({ length: 2 }, (_, i) => ({
      _id: `ship_${i + 1}`,
      priority: 'normal',
      pickup: {
        address: `Pickup ${i + 1}, Manila`,
        coordinates: { lat: 14.5995 + i * 0.01, lng: 120.9842 + i * 0.01 },
        timeWindow: { start: now, end: now + 60 * 60 * 1000 },
      },
      delivery: {
        address: `Delivery ${i + 1}, Makati`,
        coordinates: { lat: 14.5547 + i * 0.01, lng: 121.0244 + i * 0.01 },
        timeWindow: { start: now, end: now + 3 * 60 * 60 * 1000 },
      },
      package: {
        weight: 5,
        dimensions: { l: 30, w: 20, h: 10 },
        description: 'Test package',
      },
      createdAt: now - 60 * 1000,
    }));

    const drivers = Array.from({ length: 2 }, (_, i) => ({
      _id: `driver_${i + 1}`,
      name: `Driver ${i + 1}`,
      status: 'available',
      currentLocation: { lat: 14.6005 + i * 0.01, lng: 120.9852 + i * 0.01, timestamp: now },
      assignedVehicle: {
        type: 'motorcycle',
        capacity: { weight: 20, volume: 100_000, parcels: 10 },
      },
      performanceMetrics: { completionRate: 0.95, avgDeliveryTime: 35, fraudIncidents: 0 },
    }));

    const runMutation = vi.fn().mockResolvedValue(undefined);
    const flowContext = {
      runQuery: vi.fn().mockResolvedValueOnce(shipments).mockResolvedValueOnce(drivers),
      runMutation,
      traceId: 'trace_test',
      userId: 'user_test',
    };

    await autoDispatchFlow(
      { companyId: 'comp_123', timeWindow: '2 hours', maxRecommendations: 1, optimizationGoals: ['minimize_time'] },
      flowContext as any
    );

    expect(runMutation).toHaveBeenCalledWith(
      'ai_workflow_runs:create',
      expect.objectContaining({
        companyId: 'comp_123',
        flowName: 'autoDispatchFlow',
        status: 'success',
        tokensUsed: {
          input: 1000 + shipments.length * 100 + drivers.length * 50,
          output: 500 + 1 * 150,
          total: 1000 + shipments.length * 100 + drivers.length * 50 + 500 + 150,
        },
      })
    );

    const callArgs = runMutation.mock.calls.find((c) => c[0] === 'ai_workflow_runs:create')?.[1] as any;
    expect(callArgs.costUSD).toBeCloseTo(
      calculateGeminiCost('gemini-2.0-flash', callArgs.tokensUsed.input, callArgs.tokensUsed.output),
      8
    );
  });

  it('handles empty shipments and empty drivers', async () => {
    const mockAi = createMockGenkitAi();
    installGenkitConfigMocks(mockAi);
    vi.doMock('../tools/trafficTools', () => trafficToolMock);

    const { autoDispatchFlow } = await import('../flows/autoDispatch');

    // Empty shipments => graceful empty output, no cost logging.
    const ctxNoShipments = {
      runQuery: vi.fn().mockResolvedValueOnce([]),
      runMutation: vi.fn(),
      traceId: 'trace_test',
      userId: 'user_test',
    };
    const emptyResult = await autoDispatchFlow(
      { companyId: 'comp_123', timeWindow: '2 hours', maxRecommendations: 3, optimizationGoals: ['minimize_time'] },
      ctxNoShipments as any
    );
    expect(emptyResult.recommendations).toEqual([]);
    expect(ctxNoShipments.runMutation).not.toHaveBeenCalled();

    // Empty drivers => throws, logs error.
    const now = Date.now();
    const ctxNoDrivers = {
      runQuery: vi
        .fn()
        .mockResolvedValueOnce([
          {
            _id: 'ship_1',
            priority: 'high',
            pickup: {
              address: 'Pickup, Manila',
              coordinates: { lat: 14.5995, lng: 120.9842 },
              timeWindow: { start: now, end: now + 60 * 60 * 1000 },
            },
            delivery: {
              address: 'Delivery, Makati',
              coordinates: { lat: 14.5547, lng: 121.0244 },
              timeWindow: { start: now, end: now + 3 * 60 * 60 * 1000 },
            },
            package: { weight: 5, description: 'Test package' },
            createdAt: now - 60 * 1000,
          },
        ])
        .mockResolvedValueOnce([]),
      runMutation: vi.fn().mockResolvedValue(undefined),
      traceId: 'trace_test',
      userId: 'user_test',
    };

    await expect(
      autoDispatchFlow(
        { companyId: 'comp_123', timeWindow: '2 hours', maxRecommendations: 3, optimizationGoals: ['minimize_time'] },
        ctxNoDrivers as any
      )
    ).rejects.toThrow('No active drivers available for assignment');
    expect(ctxNoDrivers.runMutation).toHaveBeenCalledWith(
      'ai_workflow_runs:create',
      expect.objectContaining({ status: 'error' })
    );
  });
});
