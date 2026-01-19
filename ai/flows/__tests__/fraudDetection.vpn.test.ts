/**
 * NEXUS Fleet Management Platform
 *
 * Fraud Detection Flow Tests - VPN Detection (T027)
 *
 * Test Coverage:
 * - Detects isVPNDetected = true
 * - Returns fraudType: 'vpn'
 * - Includes VPN provider in evidence
 *
 * @module ai/flows/__tests__/fraudDetection.vpn
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createMockFlowContext,
  createMockGPSLog,
  createMockGPSLogSequence,
  createVPNGPSLogs,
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

describe('Fraud Detection Flow - VPN Detection (T027)', () => {
  let mockContext: ReturnType<typeof createMockFlowContext>;

  beforeEach(() => {
    mockContext = createMockFlowContext();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * T027.1: Detects isVPNDetected = true
   */
  describe('T027.1: VPN Flag Detection', () => {
    it('should detect VPN flag in GPS logs', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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

    it('should not flag normal GPS logs without VPN', async () => {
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
      const vpnEvidence = result.evidence.filter((e: any) => e.type === 'vpn');
      expect(vpnEvidence.length).toBe(0);
    });

    it('should detect single VPN entry', async () => {
      const singleVPNLog = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          isVPNDetected: true,
        }),
      ];

      mockContext.runQuery.mockResolvedValue(singleVPNLog);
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

    it('should detect VPN mixed with normal logs', async () => {
      const mixedLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: Date.now() - 90000,
          isVPNDetected: false,
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: Date.now() - 60000,
          isVPNDetected: true,
        }),
        createMockGPSLog({
          _id: 'gps_003',
          driverId: 'driver_001',
          timestamp: Date.now() - 30000,
          isVPNDetected: false,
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
      expect(result.fraudType).toBe('vpn');
      const vpnEvidence = result.evidence.filter((e: any) => e.type === 'vpn');
      expect(vpnEvidence.length).toBeGreaterThan(0);
    });
  });

  /**
   * T027.2: Returns fraudType: 'vpn'
   */
  describe('T027.2: Fraud Type Classification', () => {
    it('should return fraudType as "vpn" when detected', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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

      expect(result.fraudType).toBe('vpn');
    });

    it('should set high severity for VPN detection', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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

      expect(result.severity).toBe('high');
    });

    it('should not classify VPN as other fraud types', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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

      expect(result.fraudType).not.toBe('teleportation');
      expect(result.fraudType).not.toBe('mock_location');
      expect(result.fraudType).not.toBe('deviation');
      expect(result.fraudType).toBe('vpn');
    });

    it('should handle VPN combined with mock location (multiple fraud types)', async () => {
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

      expect(result.fraudType).toBe('multiple');
      const vpnEvidence = result.evidence.find((e: any) => e.type === 'vpn');
      const mockEvidence = result.evidence.find((e: any) => e.type === 'mock_location');
      expect(vpnEvidence).toBeDefined();
      expect(mockEvidence).toBeDefined();
    });
  });

  /**
   * T027.3: Includes VPN provider info in evidence
   */
  describe('T027.3: Evidence with VPN Information', () => {
    it('should include detection count in evidence data', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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
      expect(vpnEvidence.data).toHaveProperty('detectionCount');
      expect(vpnEvidence.data.detectionCount).toBeGreaterThan(0);
    });

    it('should include first detection timestamp', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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
      expect(vpnEvidence.data).toHaveProperty('firstDetection');
      expect(vpnEvidence.data.firstDetection).toBeDefined();
      expect(typeof vpnEvidence.data.firstDetection).toBe('number');
    });

    it('should include last detection timestamp', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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
      expect(vpnEvidence.data).toHaveProperty('lastDetection');
      expect(vpnEvidence.data.lastDetection).toBeDefined();
      expect(typeof vpnEvidence.data.lastDetection).toBe('number');
    });

    it('should have firstDetection before or equal to lastDetection', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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
      expect(vpnEvidence.data.firstDetection).toBeLessThanOrEqual(vpnEvidence.data.lastDetection);
    });

    it('should include descriptive evidence message', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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
      expect(vpnEvidence.description).toBeDefined();
      expect(typeof vpnEvidence.description).toBe('string');
      expect(vpnEvidence.description.length).toBeGreaterThan(0);
      expect(vpnEvidence.description.toLowerCase()).toContain('vpn');
    });
  });

  /**
   * T027.4: Multiple VPN detections
   */
  describe('T027.4: Multiple VPN Detections', () => {
    it('should count multiple VPN detections correctly', async () => {
      const multipleVPNLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: Date.now() - 90000,
          isVPNDetected: true,
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: Date.now() - 60000,
          isVPNDetected: true,
        }),
        createMockGPSLog({
          _id: 'gps_003',
          driverId: 'driver_001',
          timestamp: Date.now() - 30000,
          isVPNDetected: true,
        }),
      ];

      mockContext.runQuery.mockResolvedValue(multipleVPNLogs);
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
      expect(vpnEvidence.data.detectionCount).toBe(3);
    });

    it('should create single evidence entry for multiple VPN detections', async () => {
      const multipleVPNLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: Date.now() - 90000,
          isVPNDetected: true,
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: Date.now() - 60000,
          isVPNDetected: true,
        }),
      ];

      mockContext.runQuery.mockResolvedValue(multipleVPNLogs);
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
      // VPN detections are aggregated into a single evidence item
      expect(vpnEvidence.length).toBe(1);
    });

    it('should track time span of VPN usage', async () => {
      const baseTime = Date.now();
      const vpnLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: baseTime - 120000,
          isVPNDetected: true,
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: baseTime - 30000,
          isVPNDetected: true,
        }),
      ];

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
      expect(vpnEvidence.data.lastDetection - vpnEvidence.data.firstDetection).toBeGreaterThan(0);
    });
  });

  /**
   * Recommendations and summary
   */
  describe('Recommendations and Summary', () => {
    it('should recommend disabling VPN/proxy services', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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

      expect(result.recommendations).toBeDefined();
      expect(Array.isArray(result.recommendations)).toBe(true);
      expect(result.recommendations.length).toBeGreaterThan(0);

      const hasDisableVPN = result.recommendations.some((rec: string) =>
        rec.toLowerCase().includes('vpn') || rec.toLowerCase().includes('disable')
      );
      expect(hasDisableVPN).toBe(true);
    });

    it('should recommend verifying network connection', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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

      const hasNetworkVerify = result.recommendations.some((rec: string) =>
        rec.toLowerCase().includes('network') || rec.toLowerCase().includes('connection')
      );
      expect(hasNetworkVerify).toBe(true);
    });

    it('should recommend monitoring for repeated violations', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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

      const hasMonitoring = result.recommendations.some((rec: string) =>
        rec.toLowerCase().includes('monitor') || rec.toLowerCase().includes('violations')
      );
      expect(hasMonitoring).toBe(true);
    });

    it('should generate summary mentioning VPN detection', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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
      const vpnLogs = createVPNGPSLogs('driver_001');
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

      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should include metadata with GPS points analyzed', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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

      expect(result.metadata).toBeDefined();
      expect(result.metadata).toHaveProperty('gpsPointsAnalyzed');
      expect(result.metadata.gpsPointsAnalyzed).toBeGreaterThan(0);
      expect(result.metadata).toHaveProperty('analysisType');
      expect(result.metadata.analysisType).toBe('real-time');
    });

    it('should track analysis duration in metadata', async () => {
      const vpnLogs = createVPNGPSLogs('driver_001');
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

      expect(result.metadata).toHaveProperty('analysisDurationMs');
      expect(result.metadata.analysisDurationMs).toBeGreaterThanOrEqual(0);
    });
  });

  /**
   * Edge cases
   */
  describe('Edge Cases', () => {
    it('should handle VPN detection at edge of time range', async () => {
      const edgeVPNLogs = [
        createMockGPSLog({
          _id: 'gps_001',
          driverId: 'driver_001',
          timestamp: Date.now() - 120000, // Exactly at start
          isVPNDetected: true,
        }),
        createMockGPSLog({
          _id: 'gps_002',
          driverId: 'driver_001',
          timestamp: Date.now(), // Exactly at end
          isVPNDetected: false,
        }),
      ];

      mockContext.runQuery.mockResolvedValue(edgeVPNLogs);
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

    it('should handle sparse VPN detections (few within many normal logs)', async () => {
      const sparseVPNLogs = [
        ...createMockGPSLogSequence('driver_001', 10),
        createMockGPSLog({
          _id: 'gps_vpn_1',
          driverId: 'driver_001',
          timestamp: Date.now() - 60000,
          isVPNDetected: true,
        }),
        ...createMockGPSLogSequence('driver_001', 10, Date.now() - 30000),
      ];

      mockContext.runQuery.mockResolvedValue(sparseVPNLogs);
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
      const vpnEvidence = result.evidence.find((e: any) => e.type === 'vpn');
      expect(vpnEvidence).toBeDefined();
    });
  });
});
