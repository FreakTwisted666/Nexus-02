/**
 * NEXUS Fleet Management Platform
 *
 * AI Flow: Fraud Detection
 *
 * Analyzes GPS logs for fraud indicators including:
 * - Teleportation: Impossible speed (>200 km/h) between consecutive points
 * - Mock Location: Device-reported fake GPS coordinates
 * - VPN Detection: Proxy usage during route operations
 * - Route Deviation: Significant deviation from planned route
 * - GPS Gaps: Unexplained time gaps in GPS logs
 *
 * This flow provides real-time and historical fraud analysis with
 * automated exception creation for high-severity detections.
 *
 * @module ai/flows/fraudDetection
 */

import { defineFlow } from 'genkit';
import { z } from 'zod';

import {
  haversineDistance,
  calculateSpeed,
  detectTeleportation,
  type TeleportationResult,
} from '../../convex/gps_logs/haversine.js';
import { ai, flowExecutionOptions } from '../genkit.config.js';
import { createSuccessResponse, createErrorResponse } from '../lib/utils.js';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Analysis type determines the time window and detection strategy
 */
export const AnalysisTypeSchema = z.enum(['real-time', 'historical', 'route-specific']);

/**
 * Severity level for fraud detections
 */
export const SeveritySchema = z.enum(['low', 'medium', 'high', 'critical']);

/**
 * Fraud type categories
 */
export const FraudTypeSchema = z.enum([
  'teleportation',
  'mock_location',
  'vpn',
  'deviation',
  'gps_gap',
  'multiple',
]);

/**
 * Individual evidence item for fraud detection
 */
export const EvidenceSchema = z.object({
  type: FraudTypeSchema,
  description: z.string(),
  timestamp: z.number(),
  data: z.optional(z.unknown()),
});

/**
 * Fraud detection result output schema
 */
export const FraudDetectionOutputSchema = z.object({
  isFraudulent: z.boolean(),
  fraudType: FraudTypeSchema,
  confidence: z.number().min(0).max(1), // 0-1
  severity: SeveritySchema,
  evidence: z.array(EvidenceSchema),
  recommendations: z.array(z.string()),
  summary: z.string(),
  metadata: z.object({
    driverId: z.string(),
    timeRange: z.object({
      start: z.number(),
      end: z.number(),
    }),
    gpsPointsAnalyzed: z.number(),
    analysisType: AnalysisTypeSchema,
    analysisDurationMs: z.number(),
  }),
});

export type FraudDetectionOutput = z.infer<typeof FraudDetectionOutputSchema>;

/**
 * Input schema for the fraud detection flow
 */
export const FraudDetectionInputSchema = z.object({
  driverId: z.string().min(1, 'driverId is required'),
  timeRange: z.object({
    start: z.number(), // Unix timestamp in ms
    end: z.number(), // Unix timestamp in ms
  }),
  analysisType: AnalysisTypeSchema,
  routeId: z.optional(z.string()), // Required for route-specific analysis
  companyId: z.string().min(1, 'companyId is required'),
  thresholdKmh: z.number().positive().default(200), // Teleportation threshold
}).superRefine((value, ctx) => {
  if (value.timeRange.end <= value.timeRange.start) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['timeRange', 'end'],
      message: 'timeRange.end must be greater than timeRange.start',
    });
  }

  if (value.analysisType === 'route-specific' && !value.routeId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['routeId'],
      message: 'routeId is required when analysisType is route-specific',
    });
  }
});

export type FraudDetectionInput = z.infer<typeof FraudDetectionInputSchema>;

/**
 * GPS log entry structure (from Convex)
 */
interface GPSLog {
  _id: string;
  driverId: string;
  timestamp: number;
  coordinates: {
    lat: number;
    lng: number;
  };
  accuracy: number;
  speed: number | null;
  bearing: number | null;
  isMockLocation: boolean;
  isVPNDetected: boolean;
  altitude: number | null;
}

/**
 * Route structure (from Convex)
 */
interface Route {
  _id: string;
  driverId: string;
  plannedRoute: Array<{
    lat: number;
    lng: number;
    order: number;
  }>;
  status: string;
}

/**
 * Convex ID type - represents any Convex document ID
 */
type ConvexId = string;

/**
 * Flow context interface
 */
interface FraudDetectionContext {
  runQuery: <T = unknown>(queryName: string, args: Record<string, unknown>) => Promise<T>;
  runMutation: <T = unknown>(mutationName: string, args: Record<string, unknown>) => Promise<T>;
  traceId: string;
  userId: string;
}

/**
 * Calculates confidence score based on evidence strength
 */
function calculateConfidence(evidenceCount: number, severity: string): number {
  const baseConfidence = Math.min(evidenceCount * 0.2, 0.9);

  // Boost confidence for high-severity indicators
  const severityMultiplier = {
    critical: 1.1,
    high: 1.05,
    medium: 1.0,
    low: 0.9,
  }[severity] || 1.0;

  return Math.min(baseConfidence * severityMultiplier, 1.0);
}

/**
 * Determines severity based on confidence and fraud type
 */
function determineSeverity(
  fraudType: string,
  confidence: number,
  speedKmh: number = 0
): 'low' | 'medium' | 'high' | 'critical' {
  // Critical: Teleportation with extremely high speed (>500 km/h)
  if (fraudType === 'teleportation' && speedKmh > 500) {
    return 'critical';
  }

  // High: High confidence teleportation or any VPN usage
  if (
    (fraudType === 'teleportation' && confidence > 0.8) ||
    fraudType === 'vpn' ||
    fraudType === 'mock_location'
  ) {
    return 'high';
  }

  // Medium: Moderate confidence or significant deviation
  if (
    (fraudType === 'teleportation' && confidence > 0.5) ||
    fraudType === 'deviation' ||
    (fraudType === 'gps_gap' && confidence > 0.7)
  ) {
    return 'medium';
  }

  // Low: Low confidence indicators
  return 'low';
}

/**
 * Generates recommendations based on fraud type and severity
 */
function generateRecommendations(
  fraudType: string,
  severity: string
): string[] {
  const recommendations: string[] = [];

  switch (fraudType) {
    case 'teleportation':
      recommendations.push('Verify driver location manually via phone check');
      recommendations.push('Review route history for additional teleportation events');
      recommendations.push('Consider temporary suspension if pattern continues');
      if (severity === 'critical') {
        recommendations.push('IMMEDIATE: Pause driver assignments pending investigation');
      }
      break;

    case 'mock_location':
      recommendations.push('Conduct device inspection for mock location apps');
      recommendations.push('Require driver to disable developer options');
      recommendations.push('Re-authenticate device with enhanced verification');
      break;

    case 'vpn':
      recommendations.push('Instruct driver to disable VPN/proxy services');
      recommendations.push('Verify network connection is legitimate mobile data');
      recommendations.push('Monitor for repeated VPN usage violations');
      break;

    case 'deviation':
      recommendations.push('Contact driver to understand route deviation reason');
      recommendations.push('Verify if deviation was due to traffic, road closure, or customer request');
      recommendations.push('Document justification for route change');
      break;

    case 'gps_gap':
      recommendations.push('Investigate cause of GPS signal loss');
      recommendations.push('Check device battery and GPS settings');
      recommendations.push('Verify if gaps coincide with tunnels or indoor locations');
      break;

    case 'multiple':
      recommendations.push('Escalate to fleet manager for comprehensive review');
      recommendations.push('Consider full audit of driver activity logs');
      recommendations.push('Schedule mandatory driver training session');
      break;
  }

  return recommendations;
}

/**
 * Detects teleportation fraud by analyzing consecutive GPS points
 */
async function detectTeleportationFraud(
  gpsLogs: GPSLog[],
  thresholdKmh: number
): Promise<{
  detected: boolean;
  evidence: Array<typeof EvidenceSchema._type>;
  maxSpeed: number;
}> {
  const evidence: Array<typeof EvidenceSchema._type> = [];
  let maxSpeed = 0;
  let detected = false;

  // Sort logs by timestamp
  const sortedLogs = [...gpsLogs].sort((a, b) => a.timestamp - b.timestamp);

  // Analyze consecutive pairs
  for (let i = 0; i < sortedLogs.length - 1; i++) {
    const current = sortedLogs[i];
    const next = sortedLogs[i + 1];

    const timeDiff = next.timestamp - current.timestamp;

    // Skip if time difference is too small (GPS jitter)
    if (timeDiff < 10000) {continue;}

    // Calculate speed using the Convex haversine utilities
    const teleportResult = detectTeleportation(
      current.coordinates.lat,
      current.coordinates.lng,
      next.coordinates.lat,
      next.coordinates.lng,
      timeDiff,
      thresholdKmh
    );

    if (teleportResult.isTeleportation) {
      detected = true;
      maxSpeed = Math.max(maxSpeed, teleportResult.speedKmh);

      evidence.push({
        type: 'teleportation',
        description: teleportResult.evidence,
        timestamp: next.timestamp,
        data: {
          from: current.coordinates,
          to: next.coordinates,
          speedKmh: teleportResult.speedKmh,
          distanceKm: teleportResult.distanceKm,
          timeSeconds: teleportResult.timeSeconds,
          confidence: teleportResult.confidence,
        },
      });
    }
  }

  return { detected, evidence, maxSpeed };
}

/**
 * Detects mock location usage from GPS logs
 */
function detectMockLocationFraud(gpsLogs: GPSLog[]): {
  detected: boolean;
  evidence: Array<typeof EvidenceSchema._type>;
} {
  const evidence: Array<typeof EvidenceSchema._type> = [];
  let detected = false;

  const mockLocations = gpsLogs.filter((log) => log.isMockLocation);

  if (mockLocations.length > 0) {
    detected = true;

    // Group consecutive mock location detections
    const groups: typeof mockLocations[] = [];
    let currentGroup: typeof mockLocations = [mockLocations[0]];

    for (let i = 1; i < mockLocations.length; i++) {
      const timeDiff = mockLocations[i].timestamp - mockLocations[i - 1].timestamp;

      if (timeDiff < 60000) {
        // Within 1 minute - same group
        currentGroup.push(mockLocations[i]);
      } else {
        groups.push(currentGroup);
        currentGroup = [mockLocations[i]];
      }
    }

    if (currentGroup.length > 0) {
      groups.push(currentGroup);
    }

    // Create evidence for each group
    groups.forEach((group) => {
      evidence.push({
        type: 'mock_location',
        description: `Mock location detected for ${group.length} consecutive GPS points`,
        timestamp: group[0].timestamp,
        data: {
          pointCount: group.length,
          duration: group[group.length - 1].timestamp - group[0].timestamp,
          coordinates: group.map((log) => log.coordinates),
        },
      });
    });
  }

  return { detected, evidence };
}

/**
 * Detects VPN usage from GPS logs
 */
function detectVPNFraud(gpsLogs: GPSLog[]): {
  detected: boolean;
  evidence: Array<typeof EvidenceSchema._type>;
} {
  const evidence: Array<typeof EvidenceSchema._type> = [];
  let detected = false;

  const vpnDetections = gpsLogs.filter((log) => log.isVPNDetected);

  if (vpnDetections.length > 0) {
    detected = true;

    evidence.push({
      type: 'vpn',
      description: `VPN/proxy detected in ${vpnDetections.length} GPS log entries`,
      timestamp: vpnDetections[0].timestamp,
      data: {
        detectionCount: vpnDetections.length,
        firstDetection: vpnDetections[0].timestamp,
        lastDetection: vpnDetections[vpnDetections.length - 1].timestamp,
      },
    });
  }

  return { detected, evidence };
}

/**
 * Detects route deviation by comparing actual GPS with planned route
 */
function detectRouteDeviation(
  gpsLogs: GPSLog[],
  route: Route | null
): {
  detected: boolean;
  evidence: Array<typeof EvidenceSchema._type>;
} {
  const evidence: Array<typeof EvidenceSchema._type> = [];

  if (!route || !route.plannedRoute || route.plannedRoute.length === 0) {
    return { detected: false, evidence };
  }

  // Calculate average distance from planned route waypoints
  const deviations: number[] = [];

  gpsLogs.forEach((log) => {
    let minDistance = Infinity;

    // Find closest waypoint on planned route
    route.plannedRoute.forEach((waypoint) => {
      const distance = haversineDistance(
        log.coordinates.lat,
        log.coordinates.lng,
        waypoint.lat,
        waypoint.lng
      ).distanceM;

      if (distance < minDistance) {
        minDistance = distance;
      }
    });

    deviations.push(minDistance);
  });

  // Calculate average deviation
  const avgDeviation = deviations.reduce((sum, d) => sum + d, 0) / deviations.length;

  // Flag deviation if average is >200 meters from planned route
  if (avgDeviation > 200) {
    const maxDeviation = Math.max(...deviations);

    evidence.push({
      type: 'deviation',
      description: `Driver deviated ${avgDeviation.toFixed(0)}m average from planned route (max: ${maxDeviation.toFixed(0)}m)`,
      timestamp: gpsLogs[0].timestamp,
      data: {
        averageDeviationM: avgDeviation,
        maxDeviationM: maxDeviation,
        deviationCount: deviations.filter((d) => d > 200).length,
        totalPoints: gpsLogs.length,
      },
    });

    return { detected: true, evidence };
  }

  return { detected: false, evidence };
}

/**
 * Detects GPS gaps (unexplained time gaps in tracking)
 */
function detectGPSGaps(gpsLogs: GPSLog[]): {
  detected: boolean;
  evidence: Array<typeof EvidenceSchema._type>;
} {
  const evidence: Array<typeof EvidenceSchema._type> = [];

  const sortedLogs = [...gpsLogs].sort((a, b) => a.timestamp - b.timestamp);

  const gaps: Array<{ start: number; end: number; duration: number }> = [];

  for (let i = 0; i < sortedLogs.length - 1; i++) {
    const current = sortedLogs[i];
    const next = sortedLogs[i + 1];
    const gap = next.timestamp - current.timestamp;

    // Flag gaps >5 minutes
    if (gap > 5 * 60 * 1000) {
      gaps.push({
        start: current.timestamp,
        end: next.timestamp,
        duration: gap,
      });
    }
  }

  if (gaps.length > 0) {
    const totalGapTime = gaps.reduce((sum, gap) => sum + gap.duration, 0);

    evidence.push({
      type: 'gps_gap',
      description: `Detected ${gaps.length} GPS gap(s) totaling ${Math.round(totalGapTime / 60000)} minutes`,
      timestamp: gaps[0].start,
      data: {
        gapCount: gaps.length,
        totalGapTime: totalGapTime,
        gaps: gaps.map((gap) => ({
          duration: Math.round(gap.duration / 60000),
          start: new Date(gap.start).toISOString(),
          end: new Date(gap.end).toISOString(),
        })),
      },
    });

    return { detected: true, evidence };
  }

  return { detected: false, evidence };
}

/**
 * Main fraud detection flow
 *
 * Orchestrates all fraud detection algorithms and compiles results
 * into a comprehensive analysis with severity scoring and recommendations.
 */
export const fraudDetectionFlow = defineFlow(
  {
    name: 'fraudDetectionFlow',
    inputSchema: FraudDetectionInputSchema,
    outputSchema: FraudDetectionOutputSchema,
  },
  async (input: FraudDetectionInput, flowContext: FraudDetectionContext) => {
    const startTime = Date.now();

    try {
      // Step 1: Fetch GPS logs for the driver in the time range
      const gpsLogs = await flowContext.runQuery<GPSLog[]>('gps_logs:getByTimeRange', {
        driverId: input.driverId as ConvexId,
        startTime: input.timeRange.start,
        endTime: input.timeRange.end,
      });

      if (!gpsLogs || gpsLogs.length === 0) {
        return {
          isFraudulent: false,
          fraudType: 'gps_gap',
          confidence: 0,
          severity: 'low',
          evidence: [],
          recommendations: ['No GPS data available for analysis'],
          summary: 'No GPS logs found for the specified time range',
          metadata: {
            driverId: input.driverId,
            timeRange: input.timeRange,
            gpsPointsAnalyzed: 0,
            analysisType: input.analysisType,
            analysisDurationMs: Date.now() - startTime,
          },
        };
      }

      // Step 2: Fetch route data if route-specific analysis
      let route: Route | null = null;
      if (input.analysisType === 'route-specific' && input.routeId) {
        route = await flowContext.runQuery<Route>('routes:get', {
          routeId: input.routeId as ConvexId,
        });
      }

      // Step 3: Run all detection algorithms in parallel
      const [
        teleportationResult,
        mockLocationResult,
        vpnResult,
        deviationResult,
        gpsGapResult,
      ] = await Promise.all([
        detectTeleportationFraud(gpsLogs, input.thresholdKmh),
        Promise.resolve(detectMockLocationFraud(gpsLogs)),
        Promise.resolve(detectVPNFraud(gpsLogs)),
        Promise.resolve(detectRouteDeviation(gpsLogs, route)),
        Promise.resolve(detectGPSGaps(gpsLogs)),
      ]);

      // Step 4: Aggregate all evidence
      const allEvidence = [
        ...teleportationResult.evidence,
        ...mockLocationResult.evidence,
        ...vpnResult.evidence,
        ...deviationResult.evidence,
        ...gpsGapResult.evidence,
      ];

      // Step 5: Determine primary fraud type and overall detection
      const fraudDetections = {
        teleportation: teleportationResult.detected,
        mock_location: mockLocationResult.detected,
        vpn: vpnResult.detected,
        deviation: deviationResult.detected,
        gps_gap: gpsGapResult.detected,
      };

      const detectedTypes = Object.entries(fraudDetections)
        .filter(([_, detected]) => detected)
        .map(([type]) => type) as Array<string>;

      const isFraudulent = detectedTypes.length > 0;

      let primaryFraudType: string = 'gps_gap';
      if (detectedTypes.includes('teleportation')) {
        primaryFraudType = 'teleportation';
      } else if (detectedTypes.includes('mock_location')) {
        primaryFraudType = 'mock_location';
      } else if (detectedTypes.includes('vpn')) {
        primaryFraudType = 'vpn';
      } else if (detectedTypes.includes('deviation')) {
        primaryFraudType = 'deviation';
      } else if (detectedTypes.includes('gps_gap')) {
        primaryFraudType = 'gps_gap';
      }

      // Multiple fraud types detected
      if (detectedTypes.length > 1) {
        primaryFraudType = 'multiple';
      }

      // Step 6: Calculate confidence and severity
      const confidence = calculateConfidence(allEvidence.length, 'medium');
      const severity = determineSeverity(
        primaryFraudType,
        confidence,
        teleportationResult.maxSpeed
      );

      // Step 7: Generate recommendations
      const recommendations = generateRecommendations(primaryFraudType, severity);

      // Step 8: Generate summary
      let summary: string;
      if (isFraudulent) {
        summary = `Fraud detected: ${primaryFraudType} with ${confidence.toFixed(0)}% confidence. `;
        summary += `Found ${allEvidence.length} evidence item(s) across ${gpsLogs.length} GPS points analyzed.`;

        if (teleportationResult.detected) {
          summary += ` Maximum speed detected: ${teleportationResult.maxSpeed.toFixed(1)} km/h.`;
        }
      } else {
        summary = 'No fraud detected. GPS tracking appears normal for the specified time period.';
      }

      // Step 9: Create exception record if fraud detected and severity is high/critical
      if (isFraudulent && (severity === 'high' || severity === 'critical')) {
        await flowContext.runMutation('exceptions:create', {
          type: 'fraud_suspected',
          severity,
          description: summary,
          aiConfidence: confidence,
          metadata: {
            fraudType: primaryFraudType,
            analysisType: input.analysisType,
            evidenceCount: allEvidence.length,
            maxSpeed: teleportationResult.maxSpeed,
            routeId: input.routeId,
          },
        });
      }

      // Step 10: Log workflow execution for observability
      const latencyMs = Date.now() - startTime;

      // Note: In production, you would log to ai_workflow_runs table
      // await flowContext.runMutation('ai_workflow_runs:create', {
      //   companyId: input.companyId,
      //   flowName: 'fraudDetectionFlow',
      //   input,
      //   output: result,
      //   model: 'gemini-2.0-flash-exp',
      //   tokensUsed: { input: 0, output: 0, total: 0 },
      //   costUSD: 0,
      //   latencyMs,
      //   status: 'success',
      //   traceId: flowContext.traceId,
      //   triggeredBy: flowContext.userId,
      //   timestamp: Date.now(),
      // });

      // Step 11: Return result
      return {
        isFraudulent,
        fraudType: primaryFraudType as z.infer<typeof FraudTypeSchema>,
        confidence,
        severity,
        evidence: allEvidence,
        recommendations,
        summary,
        metadata: {
          driverId: input.driverId,
          timeRange: input.timeRange,
          gpsPointsAnalyzed: gpsLogs.length,
          analysisType: input.analysisType,
          analysisDurationMs: latencyMs,
        },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('[fraudDetectionFlow] Error:', error);

      throw new Error(`Fraud detection failed: ${errorMessage}`);
    }
  }
);

/**
 * Real-time fraud detection helper
 * Analyzes last 5 minutes of GPS data for immediate fraud detection
 */
export async function detectRealTimeFraud(
  driverId: string,
  companyId: string,
  context: FraudDetectionContext
): Promise<FraudDetectionOutput> {
  const now = Date.now();
  const fiveMinutesAgo = now - 5 * 60 * 1000;

  return fraudDetectionFlow(
    {
      driverId,
      companyId,
      timeRange: {
        start: fiveMinutesAgo,
        end: now,
      },
      analysisType: 'real-time',
    },
    context
  );
}

/**
 * Historical shift analysis helper
 * Analyzes full shift data (typically 8-12 hours) for comprehensive fraud detection
 */
export async function detectShiftFraud(
  driverId: string,
  companyId: string,
  shiftStart: number,
  shiftEnd: number,
  context: FraudDetectionContext
): Promise<FraudDetectionOutput> {
  return fraudDetectionFlow(
    {
      driverId,
      companyId,
      timeRange: {
        start: shiftStart,
        end: shiftEnd,
      },
      analysisType: 'historical',
    },
    context
  );
}

/**
 * Route-specific fraud detection helper
 * Analyzes GPS data for a single route to detect deviations
 */
export async function detectRouteFraud(
  driverId: string,
  companyId: string,
  routeId: string,
  context: FraudDetectionContext
): Promise<FraudDetectionOutput> {
  // Fetch route to get time range
  const route = await context.runQuery<Route>('routes:get', {
    routeId: routeId as ConvexId,
  });

  if (!route) {
    throw new Error(`Route ${routeId} not found`);
  }

  return fraudDetectionFlow(
    {
      driverId,
      companyId,
      routeId,
      timeRange: {
        start: route.createdAt || Date.now() - 3600000, // Default to 1 hour ago
        end: route.completedAt || Date.now(),
      },
      analysisType: 'route-specific',
    },
    context
  );
}

export default fraudDetectionFlow;
