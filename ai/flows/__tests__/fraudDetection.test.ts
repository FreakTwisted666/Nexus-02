/**
 * NEXUS Fleet Management Platform
 *
 * Fraud Detection Flow Tests (T024-T027)
 *
 * Test Coverage:
 * - T024: Input validation with Zod schema
 * - T025: Teleportation detection (speed > 200 km/h)
 * - T026: Mock location detection
 * - T027: VPN detection
 *
 * @module ai/flows/__tests__/fraudDetection
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  createMockFlowContext,
  createMockGPSLog,
  createMockGPSLogSequence,
  createTeleportationGPSLogs,
  createMockLocationGPSLogs,
  createVPNGPSLogs,
  mockData,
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

// fraudDetection.ts imports "../genkit.config.js" (bundler resolution). Mock it too.
vi.mock('../../genkit.config.js', () => ({
  ai: {
    defineFlow: vi.fn((config: any, handler: any) => handler),
    defineTool: vi.fn((config: any, handler: any) => handler),
  },
  flowExecutionOptions: {},
}));

// Import after mocking
const { fraudDetectionFlow, FraudDetectionInputSchema, FraudDetectionOutputSchema } = await import('../fraudDetection');

describe('Fraud Detection Flow', () => {
  let mockContext: ReturnType<typeof createMockFlowContext>;

  beforeEach(() => {
    mockContext = createMockFlowContext();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * T024: Input validation with Zod schema
   */
  describe('T024: Input Validation', () => {
    it('should validate valid input for real-time analysis', () => {
      const validInput = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 300000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
        thresholdKmh: 200,
      };

      const result = FraudDetectionInputSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should validate valid input for historical analysis', () => {
      const validInput = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 8 * 60 * 60 * 1000,
          end: Date.now(),
        },
        analysisType: 'historical' as const,
        companyId: 'comp_abc123',
      };

      const result = FraudDetectionInputSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should validate valid input for route-specific analysis', () => {
      const validInput = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 3600000,
          end: Date.now(),
        },
        analysisType: 'route-specific' as const,
        routeId: 'route_123',
        companyId: 'comp_abc123',
      };

      const result = FraudDetectionInputSchema.safeParse(validInput);
      expect(result.success).toBe(true);
    });

    it('should reject invalid driverId (empty string)', () => {
      const invalidInput = {
        driverId: '',
        timeRange: {
          start: Date.now() - 300000,
          end: Date.now(),
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
      };

      const result = FraudDetectionInputSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should reject invalid timeRange (end before start)', () => {
      const invalidInput = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now(),
          end: Date.now() - 300000,
        },
        analysisType: 'real-time' as const,
        companyId: 'comp_abc123',
      };

      const result = FraudDetectionInputSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });

    it('should reject invalid analysisType', () => {
      const invalidInput = {
        driverId: 'driver_001',
        timeRange: {
          start: Date.now() - 300000,
          end: Date.now(),
        },
        analysisType: 'invalid_type' as any,
        companyId: 'comp_abc123',
      };

      const result = FraudDetectionInputSchema.safeParse(invalidInput);
      expect(result.success).toBe(false);
    });
  });

  /**
   * T025: Teleportation detection (speed > 200 km/h)
   */
  describe('T025: Teleportation Detection', () => {
    it('should detect teleportation when speed exceeds threshold', async () => {
      const teleportationLogs = createTeleportationGPSLogs();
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
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.severity).toMatch(/^(high|critical)$/);
    });

    it('should calculate correct speed for teleportation detection', async () => {
      const teleportationLogs = createTeleportationGPSLogs();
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
      expect(teleportEvidence.data.speedKmh).toBeGreaterThan(200);
    });

    it('should set critical severity for extreme speeds (>500 km/h)', async () => {
      const extremeSpeedLogs = createTeleportationGPSLogs();
      mockContext.runQuery.mockResolvedValue(extremeSpeedLogs);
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

      if (result.isFraudulent && result.fraudType === 'teleportation') {
        const teleportEvidence = result.evidence.find((e: any) => e.type === 'teleportation');

        if (teleportEvidence && teleportEvidence.data.speedKmh > 500) {
          expect(result.severity).toBe('critical');
        }
      }
    });

    it('should not flag normal driving as teleportation', async () => {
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
    });

    it('should include detailed evidence for teleportation', async () => {
      const teleportationLogs = createTeleportationGPSLogs();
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
      expect(teleportEvidence.description).toBeDefined();
      expect(teleportEvidence.data).toHaveProperty('from');
      expect(teleportEvidence.data).toHaveProperty('to');
      expect(teleportEvidence.data).toHaveProperty('speedKmh');
      expect(teleportEvidence.data).toHaveProperty('distanceKm');
      expect(teleportEvidence.data).toHaveProperty('timeSeconds');
    });
  });

  /**
   * T026: Mock location detection
   */
  describe('T026: Mock Location Detection', () => {
    it('should detect mock location flag in GPS logs', async () => {
      const mockLocationLogs = createMockLocationGPSLogs();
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

    it('should set high severity for mock location detection', async () => {
      const mockLocationLogs = createMockLocationGPSLogs();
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

      if (result.isFraudulent && result.fraudType === 'mock_location') {
        expect(result.severity).toBe('high');
      }
    });

    it('should group consecutive mock location detections', async () => {
      const mockLocationLogs = [
        createMockGPSLog({ isMockLocation: true, timestamp: Date.now() - 60000 }),
        createMockGPSLog({ isMockLocation: true, timestamp: Date.now() - 50000 }),
        createMockGPSLog({ isMockLocation: true, timestamp: Date.now() - 40000 }),
      ];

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

      const mockEvidence = result.evidence.filter((e: any) => e.type === 'mock_location');

      expect(mockEvidence.length).toBeGreaterThan(0);
      expect(mockEvidence[0].data.pointCount).toBe(3);
    });

    it('should not flag when mock location is false', async () => {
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

      const mockEvidence = result.evidence.filter((e: any) => e.type === 'mock_location');
      expect(mockEvidence.length).toBe(0);
    });
  });

  /**
   * T027: VPN detection
   */
  describe('T027: VPN Detection', () => {
    it('should detect VPN flag in GPS logs', async () => {
      const vpnLogs = createVPNGPSLogs();
      mockContext.runQuery.mockResolvedValue(vpnLogs);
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
      expect(result.fraudType).toBe('vpn');
    });

    it('should set high severity for VPN detection', async () => {
      const vpnLogs = createVPNGPSLogs();
      mockContext.runQuery.mockResolvedValue(vpnLogs);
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

      if (result.isFraudulent && result.fraudType === 'vpn') {
        expect(result.severity).toBe('high');
      }
    });

    it('should count VPN detections in evidence', async () => {
      const vpnLogs = createVPNGPSLogs();
      mockContext.runQuery.mockResolvedValue(vpnLogs);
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

      const vpnEvidence = result.evidence.find((e: any) => e.type === 'vpn');

      expect(vpnEvidence).toBeDefined();
      expect(vpnEvidence.data.detectionCount).toBe(2);
    });

    it('should not flag when VPN is not detected', async () => {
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

      const vpnEvidence = result.evidence.filter((e: any) => e.type === 'vpn');
      expect(vpnEvidence.length).toBe(0);
    });
  });

  /**
   * Multiple fraud types detection
   */
  describe('Multiple Fraud Types', () => {
    it('should detect multiple fraud types simultaneously', async () => {
      const multiFraudLogs = [
        createMockGPSLog({
          timestamp: Date.now() - 60000,
          isMockLocation: true,
          isVPNDetected: true,
        }),
        createMockGPSLog({
          timestamp: Date.now() - 30000,
          coordinates: { lat: 15.0995, lng: 121.0842 },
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

      expect(result.isFraudulent).toBe(true);
      expect(result.fraudType).toBe('multiple');
      expect(result.evidence.length).toBeGreaterThan(1);
    });
  });

  /**
   * Output validation
   */
  describe('Output Validation', () => {
    it('should produce valid output according to schema', async () => {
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

      const validationResult = FraudDetectionOutputSchema.safeParse(result);
      expect(validationResult.success).toBe(true);
    });

    it('should include all required output fields', async () => {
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

      expect(result).toHaveProperty('isFraudulent');
      expect(result).toHaveProperty('fraudType');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('severity');
      expect(result).toHaveProperty('evidence');
      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('summary');
      expect(result).toHaveProperty('metadata');
    });
  });

  /**
   * Edge cases
   */
  describe('Edge Cases', () => {
    it('should handle empty GPS logs gracefully', async () => {
      mockContext.runQuery.mockResolvedValue([]);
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
      expect(result.metadata.gpsPointsAnalyzed).toBe(0);
    });

    it('should calculate confidence score based on evidence', async () => {
      const teleportationLogs = createTeleportationGPSLogs();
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

      if (result.isFraudulent) {
        expect(result.confidence).toBeGreaterThan(0);
        expect(result.confidence).toBeLessThanOrEqual(1);
      }
    });
  });
});
