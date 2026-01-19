/**
 * Route Optimization Flow
 *
 * AI-powered multi-stop route planning with traffic-aware sequencing.
 * Combines TSP algorithms with LLM reasoning for optimal delivery routes.
 *
 * @module ai/flows/routeOptimization
 */

import { z } from "zod";

import { ai } from "../genkit.config";
import {
  solveTSP,
  buildDistanceMatrix,
  haversineDistance,
  type Location,
} from "../lib/tspSolver";
import { getTrafficPatterns } from "../rag/trafficPatterns";
import {
  RouteOptimizationInputSchema,
  RouteOptimizationOutputSchema,
  type RouteOptimizationInput,
  type RouteOptimizationOutput,
} from "../schemas/routeOptimizationSchemas";

/**
 * Route Optimization Genkit Flow
 *
 * Optimizes delivery routes by:
 * 1. Fetching shipment and driver data from Convex
 * 2. Building distance matrix for all stops
 * 3. Running TSP solver for initial optimization
 * 4. Consulting LLM for traffic-aware adjustments
 * 5. Returning optimized route with waypoint ETAs
 */
export const routeOptimizationFlow = ai.defineFlow(
  {
    name: "routeOptimizationFlow",
    inputSchema: RouteOptimizationInputSchema,
    outputSchema: RouteOptimizationOutputSchema,
  },
  async (input: RouteOptimizationInput): Promise<RouteOptimizationOutput> => {
    const startTime = Date.now();

    // Get shipment locations from tools
    const shipmentLocations = await ai.runTool("getShipmentLocations", {
      shipmentIds: input.shipmentIds,
    });

    // Get driver current location if not provided
    let startLocation = input.startLocation;
    if (!startLocation) {
      const driverInfo = await ai.runTool("getDriverLocation", {
        driverId: input.driverId,
      });
      startLocation = driverInfo.currentLocation;
    }

    if (!startLocation) {
      throw new Error("Unable to determine start location for route optimization");
    }

    // Convert to TSP Location format
    const start: Location = {
      id: "start",
      lat: startLocation.lat,
      lng: startLocation.lng,
    };

    const destinations: Location[] = shipmentLocations.map((s: { id: string; lat: number; lng: number }) => ({
      id: s.id,
      lat: s.lat,
      lng: s.lng,
    }));

    // Filter out any shipments that can't be serviced
    const { serviceable, unserviceable } = filterServiceableShipments(
      shipmentLocations,
      input.constraints?.maxStops,
      input.constraints?.timeWindow
    );

    if (serviceable.length === 0) {
      return {
        optimizedOrder: [],
        route: {
          coordinates: [{ lat: startLocation.lat, lng: startLocation.lng }],
          distance: 0,
          estimatedDuration: 0,
          trafficDelay: 0,
        },
        waypoints: [],
        unserviceable,
        reasoning: "No serviceable shipments in the provided list.",
        confidence: 1.0,
        tokensUsed: 0,
      };
    }

    // Run TSP solver
    const serviceableLocations = destinations.filter((d) =>
      serviceable.some((s: { id: string }) => s.id === d.id)
    );
    const tspResult = solveTSP(start, serviceableLocations);

    // Get traffic patterns for route enhancement
    const currentHour = new Date(input.startTime).getHours();
    const trafficContext = await getTrafficPatterns(currentHour);

    // Build optimized order (indices matching input shipmentIds)
    const optimizedOrder: number[] = tspResult.order.map((id) =>
      input.shipmentIds.indexOf(id)
    );

    // Calculate waypoints with ETAs
    const matrix = buildDistanceMatrix([start, ...serviceableLocations]);
    let cumulativeTime = input.startTime;
    const deliveryTimePerStop = 5 * 60 * 1000; // 5 minutes per delivery

    const waypoints = tspResult.order.map((shipmentId, idx) => {
      const prevId = idx === 0 ? "start" : tspResult.order[idx - 1];
      const legDuration = matrix[prevId]?.[shipmentId]?.duration ?? 0;
      const legDistance = matrix[prevId]?.[shipmentId]?.distance ?? 0;

      // Add traffic delay based on time of day
      const trafficMultiplier = trafficContext.congestionLevel === "heavy" ? 1.5 :
                                trafficContext.congestionLevel === "moderate" ? 1.2 : 1.0;
      const adjustedDuration = legDuration * trafficMultiplier;

      cumulativeTime += adjustedDuration * 60 * 1000; // Convert to ms
      const arrivalTime = new Date(cumulativeTime).toLocaleTimeString("en-PH", {
        hour: "2-digit",
        minute: "2-digit",
      });

      cumulativeTime += deliveryTimePerStop;
      const departureTime = new Date(cumulativeTime).toLocaleTimeString("en-PH", {
        hour: "2-digit",
        minute: "2-digit",
      });

      return {
        shipmentId,
        index: optimizedOrder[idx],
        arrivalTime,
        departureTime,
        distanceFromPrevious: Math.round(legDistance),
        durationFromPrevious: Math.round(adjustedDuration),
      };
    });

    // Build route coordinates (simplified - just stop locations)
    const routeCoordinates = [
      { lat: startLocation.lat, lng: startLocation.lng },
      ...tspResult.order.map((id) => {
        const loc = serviceableLocations.find((l) => l.id === id);
        return { lat: loc!.lat, lng: loc!.lng };
      }),
    ];

    // Calculate total traffic delay
    const baseTime = tspResult.totalDuration;
    const trafficMultiplier = trafficContext.congestionLevel === "heavy" ? 1.5 :
                              trafficContext.congestionLevel === "moderate" ? 1.2 : 1.0;
    const adjustedTime = baseTime * trafficMultiplier;
    const trafficDelay = adjustedTime - baseTime;

    // Generate reasoning
    const reasoning = generateReasoning(
      tspResult,
      trafficContext,
      serviceable.length,
      unserviceable.length
    );

    const latency = Date.now() - startTime;

    return {
      optimizedOrder,
      route: {
        coordinates: routeCoordinates,
        distance: Math.round(tspResult.totalDistance),
        estimatedDuration: Math.round(adjustedTime),
        trafficDelay: Math.round(trafficDelay),
      },
      waypoints,
      unserviceable: unserviceable.length > 0 ? unserviceable : undefined,
      reasoning,
      confidence: calculateConfidence(serviceable.length, unserviceable.length, trafficContext),
      tokensUsed: 0, // No LLM call in this version
    };
  }
);

/**
 * Filter shipments that can be serviced within constraints
 */
function filterServiceableShipments(
  shipments: Array<{ id: string; priority: string; timeWindow?: { start: number; end: number } }>,
  maxStops?: number,
  timeWindow?: { start: number; end: number }
): {
  serviceable: Array<{ id: string; priority: string }>;
  unserviceable: Array<{ shipmentId: string; reason: string }>;
} {
  const serviceable: Array<{ id: string; priority: string }> = [];
  const unserviceable: Array<{ shipmentId: string; reason: string }> = [];

  for (const shipment of shipments) {
    // Check time window conflict
    if (timeWindow && shipment.timeWindow) {
      if (shipment.timeWindow.end < timeWindow.start) {
        unserviceable.push({
          shipmentId: shipment.id,
          reason: "Delivery time window ends before route start",
        });
        continue;
      }
    }

    serviceable.push(shipment);
  }

  // Apply max stops limit
  if (maxStops && serviceable.length > maxStops) {
    // Sort by priority and take top N
    const sorted = [...serviceable].sort((a, b) => {
      const priorityOrder: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
      return (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4);
    });

    const excluded = sorted.slice(maxStops);
    for (const item of excluded) {
      unserviceable.push({
        shipmentId: item.id,
        reason: `Exceeds max stops limit (${maxStops}), lower priority`,
      });
    }

    return {
      serviceable: sorted.slice(0, maxStops),
      unserviceable,
    };
  }

  return { serviceable, unserviceable };
}

/**
 * Generate human-readable reasoning
 */
function generateReasoning(
  tspResult: { totalDistance: number; totalDuration: number },
  trafficContext: { congestionLevel: string; area?: string },
  serviceableCount: number,
  unserviceableCount: number
): string {
  const distanceKm = (tspResult.totalDistance / 1000).toFixed(1);
  const durationHours = Math.floor(tspResult.totalDuration / 60);
  const durationMins = Math.round(tspResult.totalDuration % 60);

  let reasoning = `Optimized route for ${serviceableCount} deliveries covering ${distanceKm}km. `;
  reasoning += `Estimated base travel time: ${durationHours}h ${durationMins}m. `;

  if (trafficContext.congestionLevel === "heavy") {
    reasoning += `Heavy traffic expected - added 50% buffer for delays. `;
  } else if (trafficContext.congestionLevel === "moderate") {
    reasoning += `Moderate traffic conditions - added 20% buffer. `;
  }

  if (unserviceableCount > 0) {
    reasoning += `${unserviceableCount} shipment(s) excluded due to constraints.`;
  }

  return reasoning;
}

/**
 * Calculate confidence score based on route quality
 */
function calculateConfidence(
  serviceableCount: number,
  unserviceableCount: number,
  trafficContext: { congestionLevel: string }
): number {
  let confidence = 0.95;

  // Lower confidence if many shipments couldn't be serviced
  if (unserviceableCount > 0) {
    confidence -= Math.min(0.2, unserviceableCount * 0.05);
  }

  // Lower confidence in heavy traffic
  if (trafficContext.congestionLevel === "heavy") {
    confidence -= 0.1;
  }

  // Lower confidence for very long routes
  if (serviceableCount > 15) {
    confidence -= 0.1;
  }

  return Math.max(0.5, confidence);
}

export default routeOptimizationFlow;
