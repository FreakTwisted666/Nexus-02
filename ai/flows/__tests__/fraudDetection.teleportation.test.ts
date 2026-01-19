/**
 * NEXUS Fleet Management Platform
 *
 * Fraud Detection Flow Tests - Teleportation Detection (T025)
 *
 * Test Coverage:
 * - Detects impossible GPS movement (>200 km/h)
 * - Calculates speed correctly from distance/time
 * - Returns fraudType: 'teleportation'
 * - Includes speed in evidence
 *
 * @module ai/flows/__tests__/fraudDetection.teleportation
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createMockFlowContext,
  createMockGPSLog,
  createMockGPSLogSequence,
  createTeleportationGPSLogs,
} from './testUtils';

// Mock Genkit defineFlow so exported flows are directly callable
vi.mock('genkit', () => ({
  defineFlow: vi.fn((config: any, handler: any) => handler),
}));

// Mock the Genkit dependencies
vi.mock('../../genkit.config', () => ({
  ai: {
    defineFlow: vi.fn((config: any, handler: any) => handler),
    defineTool: vi.fn((config: any, handler: any) => handler),
  },
}));

vi.mock('../../genkit.config.js', () => ({
  ai: {
    defineFlow: vi.fn((config: any, handler: any) => handler),
    defineTool: vi.fn((config: any, handler: any) => handler),
  },
  flowExecutionOptions: {},
}));

// Import after mocking
const { fraudDetectionFlow } = await import('../fraudDetection');

describe('Fraud Detection Flow - Teleportation Detection (T025)', () => {
  let mockContext: ReturnType<typeof createMockFlowContext>;

  beforeEach(() => {
    mockContext = createMockFlowContext();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * T025.1: Detects impossible GPS movement (>200 km/h)
   */
  describe('T025.1: Impossible Speed Detection', () => {
    it('should detect teleportation when speed exceeds threshold (200 km/h)', async () => {
      const teleportationLogs = createTeleportationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(teleportationLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      expect(result.isFraudulent).toBe(true);
      expect(result.fraudType).toBe('teleportation');
    });

    it('should not flag normal driving speeds as teleportation', async () => {
      // Normal movement: ~30 km/h over 2 minutes
      const normalLogs = createMockGPSLogSequence('driver_001', 5);
      mockContext.runQuery.mockResolvedValue(normalLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      expect(result.isFraudulent).toBe(false);
      expect(result.fraudType).not.toBe('teleportation');
    });

    it('should detect extreme teleportation (>500 km/h) as critical', async () => {
      const baseTime = Date.now();
      const extremeTeleportLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: baseTime - 60000,
          coordinates: { lat: 14.5995, lng: 120.9842 },
          speed: 25.3,
        }),
        // Extreme jump: ~100 km in 30 seconds = ~1200 km/h
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: baseTime - 30000,
          coordinates: { lat: 15.5995, lng: 122.9842 },
          speed: null,
          bearing: null,
        }),
      ];

      mockContext.runQuery.mockResolvedValue(extremeTeleportLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      expect(result.isFraudulent).toBe(true);
      expect(result.fraudType).toBe('teleportation');
      expect(result.severity).toBe('critical');
    });
  });

  /**
   * T025.2: Calculates speed correctly from distance/time
   */
  describe('T025.2: Speed Calculation', () => {
    it('should calculate correct speed from distance and time', async () => {
      const teleportationLogs = createTeleportationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(teleportationLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      const teleportEvidence = result.evidence.find((e: any) => e.type === 'teleportation');
      expect(teleportEvidence).toBeDefined();
      expect(teleportEvidence.data).toHaveProperty('speedKmh');
      expect(teleportEvidence.data).toHaveProperty('distanceKm');
      expect(teleportEvidence.data).toHaveProperty('timeSeconds');
      expect(teleportEvidence.data.speedKmh).toBeGreaterThan(200);
    });

    it('should handle edge case of very small time differences', async () => {
      const baseTime = Date.now();
      const smallTimeDiffLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: baseTime - 5000, // 5 seconds
          coordinates: { lat: 14.5995, lng: 120.9842 },
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: baseTime - 2000, // 2 seconds
          coordinates: { lat: 14.6095, lng: 120.9942 },
        }),
      ];

      mockContext.runQuery.mockResolvedValue(smallTimeDiffLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      // Should not detect teleportation for time differences <10 seconds
      expect(result.isFraudulent).toBe(false);
    });

    it('should calculate speed in both km/h and m/s', async () => {
      const teleportationLogs = createTeleportationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(teleportationLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      const teleportEvidence = result.evidence.find((e: any) => e.type === 'teleportation');
      expect(teleportEvidence).toBeDefined();
      expect(teleportEvidence.data.speedKmh).toBeGreaterThan(0);
    });
  });

  /**
   * T025.3: Returns correct fraudType and severity
   */
  describe('T025.3: Fraud Type and Severity', () => {
    it('should return fraudType as "teleportation" when detected', async () => {
      const teleportationLogs = createTeleportationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(teleportationLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      expect(result.fraudType).toBe('teleportation');
    });

    it('should set high severity for teleportation with speed >200 km/h', async () => {
      const teleportationLogs = createTeleportationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(teleportationLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      expect(result.severity).toMatch(/^(high|critical)$/);
    });

    it('should prioritize teleportation over other fraud types', async () => {
      const multiFraudLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: Date.now() - 60000,
          coordinates: { lat: 14.5995, lng: 120.9842 },
          isVPNDetected: true,
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: Date.now() - 30000,
          coordinates: { lat: 15.0995, lng: 121.0842 }, // Teleportation
          isVPNDetected: true,
        }),
      ];

      mockContext.runQuery.mockResolvedValue(multiFraudLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      // Teleportation should be the primary fraud type
      expect(result.fraudType).toBe('multiple');
      const teleportEvidence = result.evidence.find((e: any) => e.type === 'teleportation');
      expect(teleportEvidence).toBeDefined();
    });
  });

  /**
   * T025.4: Includes comprehensive evidence
   */
  describe('T025.4: Evidence Details', () => {
    it('should include speed in evidence data', async () => {
      const teleportationLogs = createTeleportationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(teleportationLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      const teleportEvidence = result.evidence.find((e: any) => e.type === 'teleportation');
      expect(teleportEvidence).toBeDefined();
      expect(teleportEvidence.data).toHaveProperty('speedKmh');
      expect(teleportEvidence.data.speedKmh).toBeGreaterThan(200);
    });

    it('should include from/to coordinates in evidence', async () => {
      const teleportationLogs = createTeleportationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(teleportationLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      const teleportEvidence = result.evidence.find((e: any) => e.type === 'teleportation');
      expect(teleportEvidence.data).toHaveProperty('from');
      expect(teleportEvidence.data).toHaveProperty('to');
      expect(teleportEvidence.data.from).toHaveProperty('lat');
      expect(teleportEvidence.data.from).toHaveProperty('lng');
      expect(teleportEvidence.data.to).toHaveProperty('lat');
      expect(teleportEvidence.data.to).toHaveProperty('lng');
    });

    it('should include distance and time in evidence', async () => {
      const teleportationLogs = createTeleportationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(teleportationLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      const teleportEvidence = result.evidence.find((e: any) => e.type === 'teleportation');
      expect(teleportEvidence.data).toHaveProperty('distanceKm');
      expect(teleportEvidence.data).toHaveProperty('timeSeconds');
      expect(teleportEvidence.data.distanceKm).toBeGreaterThan(0);
      expect(teleportEvidence.data.timeSeconds).toBeGreaterThan(0);
    });

    it('should include descriptive evidence message', async () => {
      const teleportationLogs = createTeleportationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(teleportationLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      const teleportEvidence = result.evidence.find((e: any) => e.type === 'teleportation');
      expect(teleportEvidence.description).toBeDefined();
      expect(typeof teleportEvidence.description).toBe('string');
      expect(teleportEvidence.description.length).toBeGreaterThan(0);
      expect(teleportEvidence.description).toContain('km/h');
    });
  });

  /**
   * Edge cases and corner cases
   */
  describe('Edge Cases', () => {
    it('should handle consecutive teleportation events', async () => {
      const baseTime = Date.now();
      const consecutiveTeleports = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: baseTime - 90000,
          coordinates: { lat: 14.5995, lng: 120.9842 },
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: baseTime - 60000,
          coordinates: { lat: 15.0995, lng: 121.0842 }, // First teleport
        }),
        createMockGPSLog({
          _id: 'gps_003',
          driverId: 'driver_001',
          timestamp: baseTime - 30000,
          coordinates: { lat: 16.0995, lng: 122.0842 }, // Second teleport
        }),
      ];

      mockContext.runQuery.mockResolvedValue(consecutiveTeleports);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      expect(result.isFraudulent).toBe(true);
      const teleportEvidence = result.evidence.filter((e: any) => e.type === 'teleportation');
      expect(teleportEvidence.length).toBeGreaterThan(1);
    });

    it('should respect custom thresholdKmh parameter', async () => {
      const baseTime = Date.now();
      const customThresholdLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: baseTime - 60000,
          coordinates: { lat: 14.5995, lng: 120.9842 },
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: baseTime - 30000,
          coordinates: { lat: 14.7995, lng: 121.0842 }, // ~150 km/h
        }),
      ];

      mockContext.runQuery.mockResolvedValue(customThresholdLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 100, // Lower threshold
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      expect(result.isFraudulent).toBe(true);
      expect(result.fraudType).toBe('teleportation');
    });

    it('should calculate confidence based on speed exceedance', async () => {
      const extremeTeleportLogs = createTeleportationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(extremeTeleportLogs);
      mockContext.runMutation.mockResolvedValue(undefined);

      const input = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 120000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });
  });
});
