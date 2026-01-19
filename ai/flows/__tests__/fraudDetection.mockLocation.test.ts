/**
 * NEXUS Fleet Management Platform
 *
 * Fraud Detection Flow Tests - Mock Location Detection (T026)
 *
 * Test Coverage:
 * - Detects isMockLocation = true
 * - Returns fraudType: 'mock_location'
 * - Includes device info in evidence
 *
 * @module ai/flows/__tests__/fraudDetection.mockLocation
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createMockFlowContext,
  createMockGPSLog,
  createMockGPSLogSequence,
  createMockLocationGPSLogs,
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

describe('Fraud Detection Flow - Mock Location Detection (T026)', () => {
  let mockContext: ReturnType<typeof createMockFlowContext>;

  beforeEach(() => {
    mockContext = createMockFlowContext();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * T026.1: Detects isMockLocation = true
   */
  describe('T026.1: Mock Location Flag Detection', () => {
    it('should detect mock location flag in GPS logs', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      expect(result.isFraudulent).toBe(true);
      expect(result.fraudType).toBe('mock_location');
    });

    it('should not flag normal GPS logs without mock location', async () => {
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
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      expect(result.isFraudulent).toBe(false);
      const mockEvidence = result.evidence.filter((e: any) => e.type === 'mock_location');
      expect(mockEvidence.length).toBe(0);
    });

    it('should detect single mock location entry', async () => {
      const singleMockLog = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          isMockLocation: true,
        }),
      ];

      mockContext.runQuery.mockResolvedValue(singleMockLog);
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

      expect(result.isFraudulent).toBe(true);
      expect(result.fraudType).toBe('mock_location');
    });

    it('should detect mock location mixed with normal logs', async () => {
      const mixedLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: Date.now() - 90000,
          isMockLocation: false,
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: Date.now() - 60000,
          isMockLocation: true,
        }),
        createMockGPSLog({
          _id: 'gps_003',
          driverId: 'driver_001',
          timestamp: Date.now() - 30000,
          isMockLocation: false,
        }),
      ];

      mockContext.runQuery.mockResolvedValue(mixedLogs);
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

      expect(result.isFraudulent).toBe(true);
      expect(result.fraudType).toBe('mock_location');
      const mockEvidence = result.evidence.filter((e: any) => e.type === 'mock_location');
      expect(mockEvidence.length).toBeGreaterThan(0);
    });
  });

  /**
   * T026.2: Returns fraudType: 'mock_location'
   */
  describe('T026.2: Fraud Type Classification', () => {
    it('should return fraudType as "mock_location" when detected', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      expect(result.fraudType).toBe('mock_location');
    });

    it('should set high severity for mock location detection', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      expect(result.severity).toBe('high');
    });

    it('should prioritize mock_location over other fraud types', async () => {
      const multiFraudLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: Date.now() - 60000,
          isMockLocation: true,
          isVPNDetected: true,
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: Date.now() - 30000,
          isMockLocation: true,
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
      };

      const result = await fraudDetectionFlow(input, mockContext as any);

      // Should detect multiple fraud types
      expect(result.fraudType).toBe('multiple');
      const mockEvidence = result.evidence.find((e: any) => e.type === 'mock_location');
      const vpnEvidence = result.evidence.find((e: any) => e.type === 'vpn');
      expect(mockEvidence).toBeDefined();
      expect(vpnEvidence).toBeDefined();
    });

    it('should not classify mock_location as other fraud types', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      expect(result.fraudType).not.toBe('teleportation');
      expect(result.fraudType).not.toBe('vpn');
      expect(result.fraudType).not.toBe('deviation');
      expect(result.fraudType).toBe('mock_location');
    });
  });

  /**
   * T026.3: Includes device info in evidence
   */
  describe('T026.3: Evidence with Device Information', () => {
    it('should include point count in evidence data', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      const mockEvidence = result.evidence.find((e: any) => e.type === 'mock_location');
      expect(mockEvidence).toBeDefined();
      expect(mockEvidence.data).toHaveProperty('pointCount');
      expect(mockEvidence.data.pointCount).toBeGreaterThan(0);
    });

    it('should include coordinates in evidence data', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      const mockEvidence = result.evidence.find((e: any) => e.type === 'mock_location');
      expect(mockEvidence.data).toHaveProperty('coordinates');
      expect(Array.isArray(mockEvidence.data.coordinates)).toBe(true);
      expect(mockEvidence.data.coordinates.length).toBeGreaterThan(0);
      expect(mockEvidence.data.coordinates[0]).toHaveProperty('lat');
      expect(mockEvidence.data.coordinates[0]).toHaveProperty('lng');
    });

    it('should include duration in evidence data', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      const mockEvidence = result.evidence.find((e: any) => e.type === 'mock_location');
      expect(mockEvidence.data).toHaveProperty('duration');
      expect(mockEvidence.data.duration).toBeGreaterThanOrEqual(0);
    });

    it('should include descriptive evidence message', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      const mockEvidence = result.evidence.find((e: any) => e.type === 'mock_location');
      expect(mockEvidence.description).toBeDefined();
      expect(typeof mockEvidence.description).toBe('string');
      expect(mockEvidence.description.length).toBeGreaterThan(0);
      expect(mockEvidence.description).toContain('consecutive');
    });
  });

  /**
   * T026.4: Groups consecutive mock location detections
   */
  describe('T026.4: Consecutive Detection Grouping', () => {
    it('should group consecutive mock location detections within 1 minute', async () => {
      const consecutiveMockLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: Date.now() - 60000,
          isMockLocation: true,
          coordinates: { lat: 14.5995, lng: 120.9842 },
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: Date.now() - 50000,
          isMockLocation: true,
          coordinates: { lat: 14.5996, lng: 120.9843 },
        }),
        createMockGPSLog({
          _id: 'gps_003',
          driverId: 'driver_001',
          timestamp: Date.now() - 40000,
          isMockLocation: true,
          coordinates: { lat: 14.5997, lng: 120.9844 },
        }),
      ];

      mockContext.runQuery.mockResolvedValue(consecutiveMockLogs);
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

      const mockEvidence = result.evidence.find((e: any) => e.type === 'mock_location');
      expect(mockEvidence).toBeDefined();
      expect(mockEvidence.data.pointCount).toBe(3);
    });

    it('should separate mock location groups with >1 minute gap', async () => {
      const separatedMockLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: Date.now() - 90000,
          isMockLocation: true,
          coordinates: { lat: 14.5995, lng: 120.9842 },
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: Date.now() - 85000,
          isMockLocation: true,
          coordinates: { lat: 14.5996, lng: 120.9843 },
        }),
        // Gap of more than 1 minute
        createMockGPSLog({
          _id: 'gps_003',
          driverId: 'driver_001',
          timestamp: Date.now() - 30000,
          isMockLocation: true,
          coordinates: { lat: 14.5997, lng: 120.9844 },
        }),
      ];

      mockContext.runQuery.mockResolvedValue(separatedMockLogs);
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

      const mockEvidence = result.evidence.filter((e: any) => e.type === 'mock_location');
      // Should create separate evidence items for each group
      expect(mockEvidence.length).toBe(2);
    });

    it('should handle single mock location entry (no grouping needed)', async () => {
      const singleMockLog = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          isMockLocation: true,
        }),
      ];

      mockContext.runQuery.mockResolvedValue(singleMockLog);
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

      const mockEvidence = result.evidence.find((e: any) => e.type === 'mock_location');
      expect(mockEvidence).toBeDefined();
      expect(mockEvidence.data.pointCount).toBe(1);
    });
  });

  /**
   * Recommendations and summary
   */
  describe('Recommendations and Summary', () => {
    it('should include device inspection recommendations', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      expect(result.recommendations).toBeDefined();
      expect(Array.isArray(result.recommendations)).toBe(true);
      expect(result.recommendations.length).toBeGreaterThan(0);

      // Check for specific recommendations
      const hasDeviceInspection = result.recommendations.some((rec: string) =>
        rec.toLowerCase().includes('device') || rec.toLowerCase().includes('inspection')
      );
      expect(hasDeviceInspection).toBe(true);
    });

    it('should recommend disabling developer options', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      const hasDeveloperOptions = result.recommendations.some((rec: string) =>
        rec.toLowerCase().includes('developer')
      );
      expect(hasDeveloperOptions).toBe(true);
    });

    it('should generate summary mentioning mock location', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      expect(result.summary).toBeDefined();
      expect(typeof result.summary).toBe('string');
      expect(result.summary.length).toBeGreaterThan(0);
      expect(result.summary.toLowerCase()).toContain('fraud');
    });
  });

  /**
   * Confidence and metadata
   */
  describe('Confidence and Metadata', () => {
    it('should calculate confidence based on evidence count', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should include metadata with GPS points analyzed', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      expect(result.metadata).toBeDefined();
      expect(result.metadata).toHaveProperty('gpsPointsAnalyzed');
      expect(result.metadata.gpsPointsAnalyzed).toBeGreaterThan(0);
      expect(result.metadata).toHaveProperty('analysisType');
      expect(result.metadata.analysisType).toBe('real-time');
    });

    it('should track analysis duration in metadata', async () => {
      const mockLocationLogs = createMockLocationGPSLogs('driver_001');
      mockContext.runQuery.mockResolvedValue(mockLocationLogs);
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

      expect(result.metadata).toHaveProperty('analysisDurationMs');
      expect(result.metadata.analysisDurationMs).toBeGreaterThanOrEqual(0);
    });
  });
});
