import { describe, it, expect, vi, beforeEach } from 'vitest';

// Sprint requirement: mock Genkit core
vi.mock('@genkit-ai/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@genkit-ai/core')>();
  return actual;
});

vi.mock('../../genkit.config', () => ({
  ai: {
    defineFlow: vi.fn((_: unknown, handler: unknown) => handler),
    runTool: vi.fn(),
  },
}));

vi.mock('../../rag/trafficPatterns', () => ({
  getTrafficPatterns: vi.fn(),
}));

import { ai } from '../../genkit.config';
import { getTrafficPatterns } from '../../rag/trafficPatterns';
import { routeOptimizationFlow } from '../routeOptimization';

describe('Route Optimization Flow (T026: TSP integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns empty route when no serviceable shipments exist', async () => {
    const startTime = Date.now();

    (ai.runTool as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        id: 'ship_1',
        lat: 14.55,
        lng: 121.02,
        priority: 'high',
        timeWindow: { start: startTime - 6_000_000, end: startTime - 3_600_000 }, // ends before route start
      },
    ]);

    const result = await routeOptimizationFlow({
      driverId: 'driver_1',
      shipmentIds: ['ship_1'],
      startTime,
      startLocation: { lat: 14.60, lng: 120.98 },
      constraints: { timeWindow: { start: startTime, end: startTime + 7_200_000 } },
    });

    expect(result.optimizedOrder).toEqual([]);
    expect(result.route.distance).toBe(0);
    expect(result.unserviceable?.[0]).toMatchObject({
      shipmentId: 'ship_1',
      reason: 'Delivery time window ends before route start',
    });
    expect(result.confidence).toBe(1.0);
  });

  it('uses driver current location when startLocation is omitted', async () => {
    const startTime = Date.now();
    const shipmentLocations = [
      { id: 'ship_1', lat: 14.55, lng: 121.02, priority: 'urgent' },
      { id: 'ship_2', lat: 14.58, lng: 121.00, priority: 'medium' },
    ];

    (ai.runTool as unknown as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce(shipmentLocations) // getShipmentLocations
      .mockResolvedValueOnce({ currentLocation: { lat: 14.60, lng: 120.98 } }); // getDriverLocation

    (getTrafficPatterns as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      congestionLevel: 'heavy',
      area: 'EDSA',
    });

    const result = await routeOptimizationFlow({
      driverId: 'driver_1',
      shipmentIds: shipmentLocations.map((s) => s.id),
      startTime,
      constraints: { maxStops: 10 },
    });

    expect(ai.runTool).toHaveBeenCalledWith('getShipmentLocations', {
      shipmentIds: ['ship_1', 'ship_2'],
    });
    expect(ai.runTool).toHaveBeenCalledWith('getDriverLocation', {
      driverId: 'driver_1',
    });
    expect(result.optimizedOrder).toHaveLength(2);
    expect(result.route.coordinates[0]).toEqual({ lat: 14.6, lng: 120.98 });
    expect(result.route.trafficDelay).toBeGreaterThanOrEqual(0);
  });

  it('enforces maxStops by excluding lower-priority shipments', async () => {
    const startTime = Date.now();
    const shipmentLocations = [
      { id: 'urgent', lat: 14.55, lng: 121.02, priority: 'urgent' },
      { id: 'high', lat: 14.58, lng: 121.00, priority: 'high' },
      { id: 'low', lat: 14.59, lng: 121.01, priority: 'low' },
    ];

    (ai.runTool as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(shipmentLocations);
    (getTrafficPatterns as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      congestionLevel: 'light',
    });

    const result = await routeOptimizationFlow({
      driverId: 'driver_1',
      shipmentIds: shipmentLocations.map((s) => s.id),
      startTime,
      startLocation: { lat: 14.60, lng: 120.98 },
      constraints: { maxStops: 2 },
    });

    expect(result.optimizedOrder).toHaveLength(2);
    expect(result.unserviceable?.some((u) => u.shipmentId === 'low')).toBe(true);
  });
});

