/**
 * Route Optimization Schemas
 *
 * Zod schemas for routeOptimizationFlow input and output.
 *
 * @module ai/schemas/routeOptimizationSchemas
 */

import { z } from "zod";

/**
 * Input schema for route optimization flow
 */
export const RouteOptimizationInputSchema = z.object({
  driverId: z.string().describe("The driver ID to optimize route for"),
  shipmentIds: z.array(z.string()).describe("Array of shipment IDs to include in route"),
  startTime: z.number().describe("Unix timestamp for route start time"),
  startLocation: z.object({
    lat: z.number(),
    lng: z.number(),
  }).optional().describe("Starting location (defaults to driver current location)"),
  constraints: z.object({
    maxStops: z.number().optional().describe("Maximum number of stops"),
    timeWindow: z.object({
      start: z.number(),
      end: z.number(),
    }).optional().describe("Time window for all deliveries"),
    avoidTolls: z.boolean().optional().default(false).describe("Avoid toll roads"),
    prioritizeUrgent: z.boolean().optional().default(true).describe("Prioritize urgent shipments"),
  }).optional(),
});

export type RouteOptimizationInput = z.infer<typeof RouteOptimizationInputSchema>;

/**
 * Output schema for route optimization flow
 */
export const RouteOptimizationOutputSchema = z.object({
  optimizedOrder: z.array(z.number()).describe("Indices representing optimal shipment order"),
  route: z.object({
    coordinates: z.array(z.object({
      lat: z.number(),
      lng: z.number(),
    })).describe("Full route polyline coordinates"),
    distance: z.number().describe("Total distance in meters"),
    estimatedDuration: z.number().describe("Total duration in minutes"),
    trafficDelay: z.number().describe("Estimated traffic delay in minutes"),
  }),
  waypoints: z.array(z.object({
    shipmentId: z.string(),
    index: z.number(),
    arrivalTime: z.string().describe("Estimated arrival time (HH:MM format)"),
    departureTime: z.string().describe("Estimated departure time after delivery"),
    distanceFromPrevious: z.number().describe("Distance from previous stop in meters"),
    durationFromPrevious: z.number().describe("Duration from previous stop in minutes"),
  })),
  unserviceable: z.array(z.object({
    shipmentId: z.string(),
    reason: z.string(),
  })).optional().describe("Shipments that cannot be included in route"),
  reasoning: z.string().describe("AI reasoning for optimization decisions"),
  confidence: z.number().min(0).max(1).describe("Confidence score for the optimization"),
  tokensUsed: z.number().optional(),
});

export type RouteOptimizationOutput = z.infer<typeof RouteOptimizationOutputSchema>;
