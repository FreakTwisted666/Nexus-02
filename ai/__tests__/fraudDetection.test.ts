import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

import {
  createMockGenkitAi,
  installGenkitConfigMocks,
  installGenkitDefineFlowMock,
} from './mocks/genkit';

function gpsLog(params: {
  id: string;
  driverId: string;
  timestamp: number;
  lat: number;
  lng: number;
  isMockLocation?: boolean;
  isVPNDetected?: boolean;
}) {
  return {
    _id: params.id,
    driverId: params.driverId,
    timestamp: params.timestamp,
    coordinates: { lat: params.lat, lng: params.lng },
    accuracy: 10,
    speed: null,
    bearing: null,
    isMockLocation: params.isMockLocation ?? false,
    isVPNDetected: params.isVPNDetected ?? false,
    altitude: null,
  };
}

describe('fraudDetectionFlow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-18T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
  });

  it('validates inputs with FraudDetectionInputSchema', async () => {
    installGenkitDefineFlowMock();
    installGenkitConfigMocks(createMockGenkitAi());

    const { FraudDetectionInputSchema } = await import('../flows/fraudDetection');

    expect(
      FraudDetectionInputSchema.safeParse({
        driverId: 'driver_1',
        companyId: 'comp_1',
        timeRange: { start: 0, end: 1 },
        analysisType: 'real-time',
      }).success
    ).toBe(true);

    expect(
      FraudDetectionInputSchema.safeParse({
        driverId: '',
        companyId: 'comp_1',
        timeRange: { start: 0, end: 1 },
        analysisType: 'real-time',
      }).success
    ).toBe(false);

    expect(
      FraudDetectionInputSchema.safeParse({
        driverId: 'driver_1',
        companyId: 'comp_1',
        timeRange: { start: 10, end: 5 },
        analysisType: 'real-time',
      }).success
    ).toBe(false);

    expect(
      FraudDetectionInputSchema.safeParse({
        driverId: 'driver_1',
        companyId: 'comp_1',
        timeRange: { start: 0, end: 1 },
        analysisType: 'route-specific',
      }).success
    ).toBe(false);
  });

  it('produces schema-valid output and fraud classification format', async () => {
    installGenkitDefineFlowMock();
    installGenkitConfigMocks(createMockGenkitAi());

    const { fraudDetectionFlow, FraudDetectionOutputSchema } = await import('../flows/fraudDetection');

    const baseTime = Date.now();
    const logs = [
      gpsLog({
        id: 'gps_1',
        driverId: 'driver_1',
        timestamp: baseTime - 120_000,
        lat: 14.5995,
        lng: 120.9842,
      }),
      // ~5km in 60s => ~300km/h (>200 threshold)
      gpsLog({
        id: 'gps_2',
        driverId: 'driver_1',
        timestamp: baseTime - 60_000,
        lat: 14.6445,
        lng: 120.9842,
      }),
    ];

    const ctx = {
      runQuery: vi.fn().mockResolvedValueOnce(logs),
      runMutation: vi.fn().mockResolvedValue(undefined),
      traceId: 'trace_test',
      userId: 'user_test',
    };

    const result = await fraudDetectionFlow(
      {
        driverId: 'driver_1',
        companyId: 'comp_1',
        timeRange: { start: baseTime - 180_000, end: baseTime },
        analysisType: 'real-time',
        thresholdKmh: 200,
      },
      ctx as any
    );

    expect(FraudDetectionOutputSchema.safeParse(result).success).toBe(true);
    expect(result.isFraudulent).toBe(true);
    expect(result.fraudType).toBe('teleportation');
    expect(result.confidence).toBeGreaterThan(0);
    expect(result.evidence.length).toBeGreaterThan(0);
  });

  it('caps confidence and crosses thresholds with multiple evidence items', async () => {
    installGenkitDefineFlowMock();
    installGenkitConfigMocks(createMockGenkitAi());

    const { fraudDetectionFlow } = await import('../flows/fraudDetection');

    const baseTime = Date.now();
    const logs = Array.from({ length: 6 }, (_, i) =>
      gpsLog({
        id: `gps_${i + 1}`,
        driverId: 'driver_1',
        timestamp: baseTime - (6 - i) * 60_000,
        // Each step ~5km north; ~300km/h; 5 teleportation events total
        lat: 14.5995 + i * 0.045,
        lng: 120.9842,
      })
    );

    const ctx = {
      runQuery: vi.fn().mockResolvedValueOnce(logs),
      runMutation: vi.fn().mockResolvedValue(undefined),
      traceId: 'trace_test',
      userId: 'user_test',
    };

    const result = await fraudDetectionFlow(
      {
        driverId: 'driver_1',
        companyId: 'comp_1',
        timeRange: { start: baseTime - 7 * 60_000, end: baseTime },
        analysisType: 'real-time',
        thresholdKmh: 200,
      },
      ctx as any
    );

    // evidenceCount = 5 => confidence = min(5 * 0.2, 0.9) = 0.9
    expect(result.evidence).toHaveLength(5);
    expect(result.confidence).toBeCloseTo(0.9, 8);
    expect(result.severity).toBe('high');
  });
});
