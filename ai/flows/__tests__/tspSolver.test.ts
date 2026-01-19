import { describe, it, expect, vi } from 'vitest';

// Sprint requirement: mock Genkit core (even when not directly used here)
vi.mock('@genkit-ai/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@genkit-ai/core')>();
  return actual;
});

import {
  buildDistanceMatrix,
  calculateRouteDistance,
  estimateDuration,
  haversineDistance,
  nearestNeighborTSP,
  prioritySort,
  solveTSP,
  twoOptImprove,
  type Location,
} from '../../lib/tspSolver';

describe('TSP Solver (T025-T026)', () => {
  it('calculates haversine distance (symmetry, zero distance)', () => {
    const a = haversineDistance(14.5995, 120.9842, 14.5995, 120.9842);
    expect(a).toBeCloseTo(0, 6);

    const ab = haversineDistance(14.5995, 120.9842, 14.5547, 121.0244);
    const ba = haversineDistance(14.5547, 121.0244, 14.5995, 120.9842);
    expect(ab).toBeGreaterThan(0);
    expect(ab).toBeCloseTo(ba, 6);
  });

  it('estimates duration from distance using 25km/h baseline', () => {
    // 25 km at 25 km/h = 60 minutes
    const minutes = estimateDuration(25_000);
    expect(minutes).toBeCloseTo(60, 6);
  });

  it('builds a distance matrix without self-edges', () => {
    const locations: Location[] = [
      { id: 'a', lat: 0, lng: 0 },
      { id: 'b', lat: 0, lng: 1 },
      { id: 'c', lat: 1, lng: 1 },
    ];

    const matrix = buildDistanceMatrix(locations);
    expect(matrix.a).toBeDefined();
    expect(matrix.a.a).toBeUndefined();
    expect(matrix.a.b.distance).toBeGreaterThan(0);
    expect(matrix.b.a.distance).toBeGreaterThan(0);
  });

  it('produces a nearest-neighbor route for a simple line', () => {
    const start: Location = { id: 'start', lat: 0, lng: 0 };
    const destinations: Location[] = [
      { id: 'b', lat: 0, lng: 1 },
      { id: 'c', lat: 0, lng: 2 },
      { id: 'd', lat: 0, lng: 3 },
    ];

    const matrix = buildDistanceMatrix([start, ...destinations]);
    const order = nearestNeighborTSP(start, destinations, matrix);
    expect(order).toEqual(['b', 'c', 'd']);
  });

  it('two-opt never increases route distance for a fixed route', () => {
    const locations: Location[] = [
      { id: 'a', lat: 0, lng: 0 },
      { id: 'b', lat: 0, lng: 1 },
      { id: 'c', lat: 1, lng: 1 },
      { id: 'd', lat: 1, lng: 0 },
      { id: 'e', lat: 0.5, lng: 0.5 },
    ];
    const matrix = buildDistanceMatrix(locations);

    const initial = ['a', 'c', 'b', 'd', 'e'];
    const improved = twoOptImprove(initial, matrix, 50);

    const initialDist = calculateRouteDistance(initial, matrix);
    const improvedDist = calculateRouteDistance(improved, matrix);
    expect(improvedDist).toBeLessThanOrEqual(initialDist);
    expect(new Set(improved)).toEqual(new Set(initial));
  });

  it('solveTSP returns a permutation of destinations with totals', () => {
    const start: Location = { id: 'start', lat: 14.5995, lng: 120.9842 };
    const destinations: Location[] = [
      { id: 's1', lat: 14.5547, lng: 121.0244 },
      { id: 's2', lat: 14.6091, lng: 121.0223 },
      { id: 's3', lat: 14.6760, lng: 121.0437 },
    ];

    const result = solveTSP(start, destinations);
    expect(result.order).toHaveLength(destinations.length);
    expect(new Set(result.order)).toEqual(new Set(destinations.map((d) => d.id)));
    expect(result.totalDistance).toBeGreaterThan(0);
    expect(result.totalDuration).toBeGreaterThan(0);
  });

  it('prioritySort orders urgent > high > medium > low, then earlier timeWindow end', () => {
    const base = Date.now();
    const order = prioritySort([
      { id: 'low-late', priority: 'low', timeWindow: { start: base, end: base + 3000 } },
      { id: 'urgent-late', priority: 'urgent', timeWindow: { start: base, end: base + 4000 } },
      { id: 'urgent-early', priority: 'urgent', timeWindow: { start: base, end: base + 1000 } },
      { id: 'high', priority: 'high', timeWindow: { start: base, end: base + 2000 } },
    ]);

    expect(order.slice(0, 2)).toEqual(['urgent-early', 'urgent-late']);
    expect(order[2]).toBe('high');
    expect(order[3]).toBe('low-late');
  });
});

