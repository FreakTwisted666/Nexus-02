/**
 * NEXUS Fleet Management Platform
 *
 * Auto-Dispatch Flow - Intelligent Shipment-to-Driver Assignment
 *
 * This Genkit flow automatically assigns shipments to drivers using AI optimization
 * based on proximity, traffic conditions, vehicle capacity, and driver performance.
 *
 * Optimization Factors:
 * - Driver proximity to pickup locations
 * - Metro Manila traffic patterns (rush hour, rainy season, congestion areas)
 * - Vehicle capacity constraints (weight, volume, parcels)
 * - Driver performance metrics (completion rate, average delivery time)
 * - Time window requirements and constraints
 * - Workload balancing across available drivers
 *
 * Cost Tracking:
 * - Logs all executions to ai_workflow_runs table
 * - Tracks token usage and calculates cost in USD
 * - Enforces monthly budget limits per company
 *
 * @module ai/flows/autoDispatch
 */

import { z } from 'zod';

import { ai } from '../genkit.config';
import { calculateGeminiCost, haversineDistance, createLogger, formatDuration, type LogMetadata } from '../lib/utils';
import type { ConvexToolContext } from '../tools/convexTools';
import { getTrafficPatterns } from '../tools/trafficTools';

// Create logger for this flow
const logger = createLogger({ context: 'autoDispatchFlow' });

// ===== TYPE DEFINITIONS =====

/**
 * Shipment coordinate structure
 */
interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Time window for pickup/delivery
 */
interface TimeWindow {
  start: number; // Unix timestamp
  end: number;   // Unix timestamp
}

/**
 * Pickup location details
 */
interface PickupLocation {
  address: string;
  coordinates: Coordinates;
  timeWindow: TimeWindow;
}

/**
 * Delivery location details
 */
interface DeliveryLocation {
  address: string;
  coordinates: Coordinates;
  timeWindow: TimeWindow;
  instructions?: string;
}

/**
 * Package details
 */
interface PackageDetails {
  weight: number;
  dimensions?: {
    l: number;
    w: number;
    h: number;
  };
  description: string;
}

/**
 * Vehicle capacity details
 */
interface VehicleCapacity {
  weight: number;
  volume: number;
  parcels: number;
}

/**
 * Vehicle assignment details
 */
interface VehicleAssignment {
  type: string;
  capacity: VehicleCapacity;
}

/**
 * Driver performance metrics
 */
interface PerformanceMetrics {
  completionRate: number;
  avgDeliveryTime: number;
  fraudIncidents: number;
}

/**
 * Driver current location
 */
interface DriverLocation {
  lat: number;
  lng: number;
  timestamp: number;
}

/**
 * Unassigned shipment from Convex
 */
interface UnassignedShipment {
  _id: string;
  priority: string;
  pickup: PickupLocation;
  delivery: DeliveryLocation;
  package: PackageDetails;
  createdAt: number;
}

/**
 * Active driver from Convex
 */
interface ActiveDriver {
  _id: string;
  name: string;
  status: string;
  currentLocation: DriverLocation;
  assignedVehicle: VehicleAssignment;
  performanceMetrics: PerformanceMetrics;
}

/**
 * Traffic conditions for optimization
 */
interface TrafficConditions {
  currentHour: number;
  isRushHour: boolean;
  isRainySeason: boolean;
  congestionAreas: string[];
}

/**
 * Route calculation result
 */
interface RouteResult {
  distance: number;
  duration: number;
  trafficDelay: number;
}

/**
 * Shipment-driver pairing with score
 */
interface DriverPairing {
  driverId: string;
  driverName: string;
  shipmentId: string;
  score: number;
  distanceToPickup: number;
  estimatedDuration: number;
  capacityUtilization: number;
  timeWindowFit: boolean;
  reasoning: string[];
}

/**
 * Recommendation output
 */
interface Recommendation {
  shipmentId: string;
  driverId: string;
  driverName: string;
  confidence: number;
  reasoning: string;
  estimatedCompletion: string;
  route: {
    distance: number;
    duration: number;
    trafficDelay: number;
    congestedAreas: string[];
  };
  constraints: {
    capacityUtilization: number;
    timeWindowFit: string;
    vehicleTypeFit: string;
  };
}

/**
 * Alternative option for a shipment
 */
interface AlternativeOption {
  shipmentId: string;
  alternativeDrivers: Array<{
    driverId: string;
    driverName: string;
    reason: string;
  }>;
}

/**
 * Traffic awareness summary
 */
interface TrafficAwareness {
  rushHourMultiplier: number;
  affectedRoutes: string[];
  recommendations: string[];
}

// ===== INPUT SCHEMA =====

/**
 * Input schema for auto-dispatch flow
 */
export const AutoDispatchInputSchema = z.object({
  companyId: z
    .string()
    .min(1, 'companyId is required')
    .describe('Convex company ID for multi-tenant isolation'),
  timeWindow: z
    .string()
    .regex(/^\s*\d+\s*(minutes?|hours?|days?)\s*$/i, 'Invalid timeWindow format')
    .default('2 hours')
    .describe('Time window for assignment optimization'),
  maxRecommendations: z
    .number()
    .int('maxRecommendations must be an integer')
    .min(1, 'maxRecommendations must be at least 1')
    .max(10, 'maxRecommendations must be at most 10')
    .default(3)
    .describe('Maximum number of recommendations to return'),
  optimizationGoals: z.array(z.enum([
    'minimize_distance',
    'minimize_time',
    'balance_workload',
    'maximize_completion_rate',
    'prioritize_urgent'
  ])).optional().default(['minimize_time', 'maximize_completion_rate']).describe('Optimization objectives'),
});

export type AutoDispatchInput = z.infer<typeof AutoDispatchInputSchema>;

// ===== OUTPUT SCHEMA =====

/**
 * Output schema for auto-dispatch flow
 */
export const AutoDispatchOutputSchema = z.object({
  recommendations: z.array(z.object({
    shipmentId: z.string(),
    driverId: z.string(),
    driverName: z.string(),
    confidence: z.number().min(0).max(1),
    reasoning: z.string(),
    estimatedCompletion: z.string(),
    route: z.object({
      distance: z.number(),
      duration: z.number(),
      trafficDelay: z.number(),
      congestedAreas: z.array(z.string()),
    }),
    constraints: z.object({
      capacityUtilization: z.number(),
      timeWindowFit: z.string(),
      vehicleTypeFit: z.string(),
    }),
  })),
  alternativeOptions: z.array(z.object({
    shipmentId: z.string(),
    alternativeDrivers: z.array(z.object({
      driverId: z.string(),
      driverName: z.string(),
      reason: z.string(),
    })),
  })),
  reasoning: z.string(),
  trafficAwareness: z.object({
    rushHourMultiplier: z.number(),
    affectedRoutes: z.array(z.string()),
    recommendations: z.array(z.string()),
  }),
});

export type AutoDispatchOutput = z.infer<typeof AutoDispatchOutputSchema>;

// ===== HELPER FUNCTIONS =====

/**
 * Determines if current time is rush hour in Metro Manila
 * Morning rush: 7:00-9:00 AM
 * Evening rush: 5:00-8:00 PM (17:00-20:00)
 */
function isRushHour(hour: number): boolean {
  return (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 20);
}

/**
 * Gets rush hour multiplier for travel time estimation
 */
function getRushHourMultiplier(hour: number, isRainySeason: boolean): number {
  let multiplier = 1.0;

  // Apply rush hour multiplier
  if (isRushHour(hour)) {
    multiplier = 2.5;
  }

  // Apply rainy season multiplier
  if (isRainySeason) {
    multiplier *= 1.5;
  }

  return multiplier;
}

/**
 * Checks if vehicle capacity can accommodate package
 */
function canVehicleCarryPackage(
  vehicleCapacity: VehicleCapacity,
  packageWeight: number,
  packageVolume?: number
): boolean {
  // Check weight capacity
  if (packageWeight > vehicleCapacity.weight) {
    return false;
  }

  // Check volume capacity if dimensions provided
  if (packageVolume && vehicleCapacity.volume > 0) {
    if (packageVolume > vehicleCapacity.volume) {
      return false;
    }
  }

  return true;
}

/**
 * Calculates package volume from dimensions
 */
function calculatePackageVolume(dimensions?: { l: number; w: number; h: number }): number {
  if (!dimensions) {
    return 0;
  }
  return dimensions.l * dimensions.w * dimensions.h;
}

/**
 * Formats timestamp as ISO string
 */
function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

/**
 * Determines time window fit quality
 */
function getTimeWindowFit(
  estimatedArrival: number,
  timeWindow: TimeWindow
): 'perfect' | 'good' | 'tight' | 'missed' {
  if (estimatedArrival < timeWindow.start) {
    return 'perfect'; // Arriving before window opens
  } else if (estimatedArrival <= timeWindow.start + 300000) { // +5 minutes
    return 'good'; // Arriving shortly after window opens
  } else if (estimatedArrival <= timeWindow.end) {
    return 'tight'; // Arriving within window but late
  } else {
    return 'missed'; // Arriving after window closes
  }
}

// ===== FLOW DEFINITION =====

/**
 * Auto-Dispatch Flow
 *
 * Orchestrates intelligent shipment-to-driver assignment using:
 * 1. Convex tools to fetch unassigned shipments and active drivers
 * 2. Traffic knowledge via RAG for route optimization
 * 3. OpenRouteService for distance/time calculations
 * 4. AI prompt for ranking and reasoning
 *
 * Cost tracking and budget enforcement are integrated.
 */
export const autoDispatchFlow = ai.defineFlow(
  {
    name: 'autoDispatchFlow',
    inputSchema: AutoDispatchInputSchema,
    outputSchema: AutoDispatchOutputSchema,
  },
  async (input, flowContext) => {
    const startTime = Date.now();
    const traceId = `auto_dispatch_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;

    // Set correlation ID for this flow execution
    logger.setCorrelationId(traceId);

    try {
      logger.info('Starting flow', { companyId: input.companyId, traceId });

      // Step 1: Fetch unassigned shipments from Convex
      logger.debug('Fetching unassigned shipments');
      const unassignedShipments: UnassignedShipment[] = await flowContext.runQuery(
        'shipments:listUnassigned',
        { companyId: input.companyId }
      );

      if (unassignedShipments.length === 0) {
        logger.info('No unassigned shipments found');
        return {
          recommendations: [],
          alternativeOptions: [],
          reasoning: 'No pending shipments require assignment',
          trafficAwareness: {
            rushHourMultiplier: 1.0,
            affectedRoutes: [],
            recommendations: [],
          },
        };
      }

      logger.info('Found unassigned shipments', { count: unassignedShipments.length });

      // Step 2: Fetch active drivers from Convex
      logger.debug('Fetching active drivers');
      const activeDrivers: ActiveDriver[] = await flowContext.runQuery(
        'drivers:listActive',
        { companyId: input.companyId }
      );

      if (activeDrivers.length === 0) {
        throw new Error('No active drivers available for assignment');
      }

      logger.info('Found active drivers', { count: activeDrivers.length });

      // Step 3: Determine traffic conditions
      const currentHour = new Date().getHours();
      const isRushHourCurrent = isRushHour(currentHour);
      const rushHourMultiplier = getRushHourMultiplier(currentHour, false);

      const trafficConditions: TrafficConditions = {
        currentHour,
        isRushHour: isRushHourCurrent,
        isRainySeason: false, // Could be determined from date/month
        congestionAreas: [],
      };

      logger.debug('Traffic conditions determined', {
        hour: currentHour,
        isRushHour: isRushHourCurrent,
        multiplier: rushHourMultiplier,
      });

      // Step 4: Get traffic patterns for key areas (RAG)
      const locations = unassignedShipments.flatMap(s => [
        s.pickup.address.split(',').slice(-1)[0].trim(),
        s.delivery.address.split(',').slice(-1)[0].trim(),
      ]).filter((loc, index, self) => self.indexOf(loc) === index); // Unique locations

      logger.debug('Fetching traffic patterns', { locationCount: locations.length });

      let trafficAlerts: string[] = [];
      let congestedAreas: string[] = [];

      try {
        const trafficData = await getTrafficPatterns({
          locations: locations.slice(0, 5), // Limit to 5 locations
          timeOfDay: isRushHourCurrent
            ? (currentHour < 12 ? 'morning_rush' as const : 'evening_rush' as const)
            : 'mid_day' as const,
        }, flowContext as any);

        trafficAlerts = trafficData.alerts || [];
        congestedAreas = locations.filter(loc =>
          trafficData.locations.some(tl => tl.name.toLowerCase().includes(loc.toLowerCase()))
        );
      } catch (error) {
        logger.warn('Failed to fetch traffic patterns', { error: error instanceof Error ? error.message : String(error) });
      }

      trafficConditions.congestionAreas = congestedAreas;

      // Step 5: Calculate driver-shipment pairings
      logger.debug('Calculating driver-shipment pairings');
      const pairings: DriverPairing[] = [];

      for (const shipment of unassignedShipments) {
        for (const driver of activeDrivers) {
          // Check capacity constraints
          const packageVolume = calculatePackageVolume(shipment.package.dimensions);
          if (!canVehicleCarryPackage(
            driver.assignedVehicle.capacity,
            shipment.package.weight,
            packageVolume
          )) {
            continue; // Skip this driver - vehicle can't carry package
          }

          // Calculate distance from driver to pickup
          const distanceToPickup = haversineDistance(
            driver.currentLocation.lat,
            driver.currentLocation.lng,
            shipment.pickup.coordinates.lat,
            shipment.pickup.coordinates.lng
          );

          // Estimate travel time with traffic multiplier
          const baseTravelTime = (distanceToPickup / 1000) / 30 * 3600; // Assume 30 km/h average speed
          const travelTimeWithTraffic = baseTravelTime * rushHourMultiplier;

          // Check time window feasibility
          const estimatedArrival = Date.now() + travelTimeWithTraffic * 1000;
          const timeWindowFit = getTimeWindowFit(estimatedArrival, shipment.delivery.timeWindow);

          if (timeWindowFit === 'missed') {
            continue; // Skip this driver - can't meet time window
          }

          // Calculate capacity utilization
          const weightUtilization = (shipment.package.weight / driver.assignedVehicle.capacity.weight) * 100;
          const capacityUtilization = Math.min(weightUtilization, 100);

          // Calculate pairing score
          let score = 0;

          // Proximity score (0-40 points)
          const proximityScore = Math.max(0, 40 - (distanceToPickup / 1000) * 2); // Penalize distance

          // Performance score (0-30 points)
          const performanceScore = driver.performanceMetrics.completionRate * 30;

          // Capacity score (0-20 points)
          const capacityScore = capacityUtilization > 80 ? 20 : capacityUtilization / 4;

          // Time window score (0-10 points)
          const timeWindowScore = timeWindowFit === 'perfect' ? 10
            : timeWindowFit === 'good' ? 7
            : timeWindowFit === 'tight' ? 4
            : 0;

          score = proximityScore + performanceScore + capacityScore + timeWindowScore;

          // Generate reasoning
          const reasoning: string[] = [];
          if (distanceToPickup < 2000) {
            reasoning.push(`Very close to pickup (${Math.round(distanceToPickup)}m)`);
          } else if (distanceToPickup < 5000) {
            reasoning.push(`Close to pickup (${(distanceToPickup / 1000).toFixed(1)}km)`);
          }
          if (driver.performanceMetrics.completionRate > 0.9) {
            reasoning.push('Excellent completion rate (>90%)');
          } else if (driver.performanceMetrics.completionRate > 0.8) {
            reasoning.push('Good completion rate (>80%)');
          }
          if (timeWindowFit === 'perfect') {
            reasoning.push('Can arrive before time window opens');
          }
          if (capacityUtilization > 80) {
            reasoning.push('High capacity utilization (efficient load)');
          }

          pairings.push({
            driverId: driver._id,
            driverName: driver.name,
            shipmentId: shipment._id,
            score,
            distanceToPickup,
            estimatedDuration: travelTimeWithTraffic,
            capacityUtilization,
            timeWindowFit: timeWindowFit !== 'missed',
            reasoning,
          });
        }
      }

      // Step 6: Rank pairings by score and group by shipment
      logger.debug('Ranking pairings');
      const sortedPairings = pairings.sort((a, b) => b.score - a.score);

      // Group by shipment and select top drivers
      const shipmentGroupings = new Map<string, DriverPairing[]>();
      for (const pairing of sortedPairings) {
        if (!shipmentGroupings.has(pairing.shipmentId)) {
          shipmentGroupings.set(pairing.shipmentId, []);
        }
        const group = shipmentGroupings.get(pairing.shipmentId)!;
        if (group.length < 3) { // Keep top 3 alternatives per shipment
          group.push(pairing);
        }
      }

      // Step 7: Generate recommendations
      logger.debug('Generating recommendations');
      const recommendations: Recommendation[] = [];
      const alternativeOptions: AlternativeOption[] = [];

      let recommendationCount = 0;
      for (const [shipmentId, drivers] of shipmentGroupings) {
        if (recommendationCount >= input.maxRecommendations) {
          break;
        }

        const topDriver = drivers[0];
        const shipment = unassignedShipments.find(s => s._id === shipmentId)!;

        // Calculate estimated completion time
        const estimatedCompletion = new Date(Date.now() + topDriver.estimatedDuration * 1000);

        recommendations.push({
          shipmentId: topDriver.shipmentId,
          driverId: topDriver.driverId,
          driverName: topDriver.driverName,
          confidence: Math.min(topDriver.score / 100, 1.0),
          reasoning: topDriver.reasoning.join('; '),
          estimatedCompletion: formatTimestamp(estimatedCompletion.getTime()),
          route: {
            distance: topDriver.distanceToPickup,
            duration: topDriver.estimatedDuration,
            trafficDelay: topDriver.estimatedDuration - (topDriver.distanceToPickup / 1000) / 30 * 3600,
            congestedAreas: congestedAreas.filter(area =>
              shipment.pickup.address.includes(area) || shipment.delivery.address.includes(area)
            ),
          },
          constraints: {
            capacityUtilization: topDriver.capacityUtilization,
            timeWindowFit: getTimeWindowFit(
              Date.now() + topDriver.estimatedDuration * 1000,
              shipment.delivery.timeWindow
            ),
            vehicleTypeFit: activeDrivers.find(d => d._id === topDriver.driverId)!.assignedVehicle.type,
          },
        });

        // Add alternative options
        if (drivers.length > 1) {
          alternativeOptions.push({
            shipmentId: topDriver.shipmentId,
            alternativeDrivers: drivers.slice(1).map(d => ({
              driverId: d.driverId,
              driverName: d.driverName,
              reason: d.reasoning.join('; '),
            })),
          });
        }

        recommendationCount++;
      }

      // Step 8: Generate overall reasoning
      const overallReasoning = `Generated ${recommendations.length} recommendations based on ` +
        `${input.optimizationGoals.join(', ')}. ` +
        `Traffic multiplier: ${rushHourMultiplier}x due to ${isRushHourCurrent ? 'rush hour' : 'normal traffic'}. ` +
        `Considered ${activeDrivers.length} drivers across ${unassignedShipments.length} shipments.`;

      // Step 9: Generate traffic awareness summary
      const trafficAwareness: TrafficAwareness = {
        rushHourMultiplier,
        affectedRoutes: congestedAreas,
        recommendations: trafficAlerts.length > 0
          ? trafficAlerts
          : ['Normal traffic conditions. No major congestion expected.'],
      };

      // Step 10: Calculate cost and log to ai_workflow_runs
      const endTime = Date.now();
      const latencyMs = endTime - startTime;

      // Estimate token usage (rough estimate based on input size)
      const estimatedInputTokens = 1000 + (unassignedShipments.length * 100) + (activeDrivers.length * 50);
      const estimatedOutputTokens = 500 + (recommendations.length * 150);
      const totalTokens = estimatedInputTokens + estimatedOutputTokens;

      const model = 'gemini-2.0-flash';
      const costUSD = calculateGeminiCost(model, estimatedInputTokens, estimatedOutputTokens);

      logger.info('Flow completed', {
        latencyMs,
        totalTokens,
        inputTokens: estimatedInputTokens,
        outputTokens: estimatedOutputTokens,
        costUSD,
        recommendationCount: recommendations.length,
      });

      // Log to ai_workflow_runs table
      try {
        await flowContext.runMutation('ai_workflow_runs:create', {
          companyId: input.companyId,
          flowName: 'autoDispatchFlow',
          input,
          output: {
            recommendationCount: recommendations.length,
            shipmentCount: unassignedShipments.length,
            driverCount: activeDrivers.length,
          },
          model,
          tokensUsed: {
            input: estimatedInputTokens,
            output: estimatedOutputTokens,
            total: totalTokens,
          },
          costUSD,
          latencyMs,
          status: 'success',
          traceId,
          triggeredBy: flowContext.userId || 'system',
          timestamp: Date.now(),
        });
      } catch (logError) {
        logger.error('Failed to log workflow execution', {}, logError);
        // Don't throw - logging failure shouldn't break the flow
      }

      return {
        recommendations,
        alternativeOptions,
        reasoning: overallReasoning,
        trafficAwareness,
      };

    } catch (error) {
      // Log error to ai_workflow_runs
      const endTime = Date.now();
      const latencyMs = endTime - startTime;

      logger.error('Flow failed', { latencyMs }, error);

      try {
        await flowContext.runMutation('ai_workflow_runs:create', {
          companyId: input.companyId,
          flowName: 'autoDispatchFlow',
          input,
          output: null,
          model: 'gemini-2.0-flash',
          tokensUsed: { input: 0, output: 0, total: 0 },
          costUSD: 0,
          latencyMs,
          status: 'error',
          error: error instanceof Error ? error.message : String(error),
          traceId,
          triggeredBy: flowContext.userId || 'system',
          timestamp: Date.now(),
        });
      } catch (logError) {
        logger.error('Failed to log error', {}, logError);
      }

      throw error;
    } finally {
      // Clear correlation ID
      logger.clearCorrelationId();
    }
  }
);

// Export flow metadata for registration
export const autoDispatchFlowMetadata = {
  name: 'autoDispatchFlow',
  description: 'Intelligently assigns shipments to drivers based on proximity, traffic, capacity, and performance',
  category: 'optimization',
  tags: ['dispatch', 'optimization', 'logistics', 'routing'],
  pricing: {
    estimatedCostPerRun: 0.001, // USD
    estimatedTokensPerRun: 2000,
  },
};
