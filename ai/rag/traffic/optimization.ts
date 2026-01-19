/**
 * Traffic Route Optimization
 *
 * Route optimization functions considering traffic patterns,
 * congestion hotspots, and alternative routes.
 *
 * @module ai/rag/traffic/optimization
 */

import { TrafficKnowledgeDoc } from './types';

/**
 * Route optimization options
 */
export interface RouteOptimizationInput {
  origin: { lat: number; lng: number; name: string };
  destination: { lat: number; lng: number; name: string };
  timeOfDay: string;
  avoidTolls?: boolean;
  vehicleType?: 'motorcycle' | 'car' | 'truck';
}

/**
 * Alternative route suggestion
 */
export interface AlternativeRoute {
  name: string;
  description: string;
  timeSavings: string; // e.g., "20-30 minutes"
  advantages: string[];
  disadvantages: string[];
  applicableWhen: string[];
}

/**
 * Gets alternative route suggestions
 *
 * @param input - Route optimization parameters
 * @param allDocs - All traffic knowledge documents
 * @returns Array of alternative routes
 */
export function getAlternativeRoutes(
  input: RouteOptimizationInput,
  allDocs: TrafficKnowledgeDoc[]
): AlternativeRoute[] {
  const alternatives: AlternativeRoute[] = [];
  const { origin, destination, timeOfDay, avoidTolls, vehicleType } = input;

  const isRushHour =
    timeOfDay.includes('6:00') ||
    timeOfDay.includes('7:00') ||
    timeOfDay.includes('8:00') ||
    timeOfDay.includes('17:00') ||
    timeOfDay.includes('18:00') ||
    timeOfDay.includes('19:00');

  // EDSA alternatives
  const usesEDSA =
    origin.name.toLowerCase().includes('edsa') ||
    destination.name.toLowerCase().includes('edsa');

  if (usesEDSA && isRushHour) {
    alternatives.push({
      name: 'C5 Corridor',
      description: 'Use C5 instead of EDSA for north-south travel',
      timeSavings: '20-40 minutes',
      advantages: [
        'Less congested than EDSA during rush hours',
        'Good alternative for BGC, Ortigas, QC trips',
        'Average speed 20-25 km/h vs EDSA 10-15 km/h',
      ],
      disadvantages: [
        'Some bottleneck areas (Kalayaan Bridge, BGC exits)',
        'U-turn slots cause delays',
      ],
      applicableWhen: ['Rush hours', 'EDSA gridlock reported'],
    });

    alternatives.push({
      name: 'Skyway System',
      description: 'Elevated expressway bypassing street-level traffic',
      timeSavings: '40-60 minutes',
      advantages: [
        'Average speed 60-80 km/h',
        'Protected from flooding',
        'Consistent travel times',
      ],
      disadvantages: [
        'Toll required (PHP 200+ for full route)',
        'Height limit: 2.2 meters',
        'Motorcycles not allowed',
      ],
      applicableWhen: [
        'Rush hours',
        'Vehicle under height limit',
        'Willing to pay toll',
      ],
    });
  }

  // Truck-specific alternatives
  if (vehicleType === 'truck') {
    alternatives.push({
      name: 'Truck Bypass Routes',
      description: 'Designated truck routes avoiding city center',
      timeSavings: '15-30 minutes',
      advantages: [
        'Avoids truck ban zones (6-9 AM, 5-8 PM)',
        'Wider roads suitable for large vehicles',
        'Less enforcement issues',
      ],
      disadvantages: [
        'Longer distance',
        'May not be direct for all destinations',
      ],
      applicableWhen: ['Rush hours', 'Large truck deliveries'],
    });
  }

  // Motorcycle-specific suggestions
  if (vehicleType === 'motorcycle') {
    alternatives.push({
      name: 'Interior Streets',
      description: 'Use smaller streets to weave through congestion',
      timeSavings: '30-50 minutes',
      advantages: [
        'Can use narrow streets cars cannot',
        '2-3x faster than cars in traffic',
        'Multiple route options',
      ],
      disadvantages: [
        'Higher accident risk',
        'No Skyway access',
        'Weather exposure',
      ],
      applicableWhen: ['Severe congestion', 'Experienced riders'],
    });
  }

  // Toll-free alternatives
  if (avoidTolls) {
    alternatives.push({
      name: 'Surface Street Routes',
      description: 'Non-toll routes avoiding Skyway and expressways',
      timeSavings: 'Variable (may be slower)',
      advantages: [
        'No toll costs',
        'More route options',
        'Access to local areas',
      ],
      disadvantages: [
        'Heavier traffic',
        'More intersections',
        'Longer travel time',
      ],
      applicableWhen: ['Budget-conscious', 'Non-urgent deliveries'],
    });
  }

  // Flood-prone area alternatives (rainy season)
  const floodProneAreas = ['España', 'Taft', 'C5-Kalayaan', 'Marcos Highway'];
  const routeHasFloodArea = floodProneAreas.some(area =>
    origin.name.toLowerCase().includes(area.toLowerCase()) ||
    destination.name.toLowerCase().includes(area.toLowerCase())
  );

  if (routeHasFloodArea) {
    alternatives.push({
      name: 'Flood-Safe Routes',
      description: 'Avoid flood-prone areas using elevated streets',
      timeSavings: '30-60 minutes (vs being stuck)',
      advantages: [
        'Avoids flood-prone areas',
        'Uses elevated roads',
        'Reliable during rain',
      ],
      disadvantages: [
        'May be longer distance',
        'Requires advance planning',
      ],
      applicableWhen: ['Rainy weather', 'Flood warnings'],
    });
  }

  return alternatives;
}

/**
 * Optimizes route based on current conditions
 *
 * @param input - Route optimization parameters
 * @param prediction - Traffic prediction
 * @param allDocs - All traffic knowledge documents
 * @returns Optimized route recommendation
 */
export function optimizeRoute(
  input: RouteOptimizationInput,
  prediction: { expectedDelay: number; congestionLevel: string },
  allDocs: TrafficKnowledgeDoc[]
): {
  primaryRoute: string;
  alternatives: AlternativeRoute[];
  totalDistance?: number;
  estimatedTime?: number;
  recommendations: string[];
} {
  const alternatives = getAlternativeRoutes(input, allDocs);
  const recommendations: string[] = [];

  // Build recommendations based on prediction
  if (prediction.congestionLevel === 'severe') {
    recommendations.push('Consider postponing non-essential travel');
    recommendations.push('Use Skyway if vehicle meets height requirements');
  } else if (prediction.congestionLevel === 'high') {
    recommendations.push('Allow 2-3x normal travel time');
    recommendations.push('Check Waze for real-time incidents');
  } else {
    recommendations.push('Normal traffic conditions expected');
  }

  // Time-specific recommendations
  const hour = parseInt(input.timeOfDay.split(':')[0]);
  if (hour >= 6 && hour <= 9) {
    recommendations.push('Morning rush: Start before 6 AM or after 9:30 AM');
  } else if (hour >= 17 && hour <= 20) {
    recommendations.push('Evening rush: Avoid 5-8 PM if possible');
  }

  // Vehicle-specific recommendations
  if (input.vehicleType === 'truck') {
    recommendations.push('Note: Truck ban 6-9 AM and 5-8 PM on major roads');
  } else if (input.vehicleType === 'motorcycle') {
    recommendations.push('Motorcycle: Can use alternative routes through smaller streets');
  }

  return {
    primaryRoute: `Direct route from ${input.origin.name} to ${input.destination.name}`,
    alternatives,
    recommendations,
  };
}

/**
 * Evaluates whether to take an alternative route
 *
 * @param currentRoute - Current planned route
 * @param alternative - Alternative route option
 * @param currentConditions - Current traffic conditions
 * @returns Recommendation with reasoning
 */
export function evaluateAlternativeRoute(
  currentRoute: string,
  alternative: AlternativeRoute,
  currentConditions: { congestionLevel: string; expectedDelay: number }
): {
  shouldTakeAlternative: boolean;
  reasoning: string;
  confidence: 'high' | 'medium' | 'low';
} {
  // High congestion = consider alternatives
  if (currentConditions.congestionLevel === 'severe') {
    return {
      shouldTakeAlternative: true,
      reasoning: `Current route has severe congestion (${currentConditions.expectedDelay}% delay). ${alternative.name} offers ${alternative.timeSavings} time savings.`,
      confidence: 'high',
    };
  }

  // Moderate congestion with significant time savings
  if (
    currentConditions.congestionLevel === 'high' &&
    alternative.timeSavings.includes('40') ||
    alternative.timeSavings.includes('50') ||
    alternative.timeSavings.includes('60')
  ) {
    return {
      shouldTakeAlternative: true,
      reasoning: `High congestion detected. ${alternative.name} could save ${alternative.timeSavings}.`,
      confidence: 'medium',
    };
  }

  // Low congestion - stick with current route
  if (currentConditions.congestionLevel === 'low') {
    return {
      shouldTakeAlternative: false,
      reasoning: `Current route has good traffic. Alternative not necessary at this time.`,
      confidence: 'high',
    };
  }

  return {
    shouldTakeAlternative: false,
    reasoning: `Conditions don't strongly warrant route change. Monitor traffic updates.`,
    confidence: 'medium',
  };
}
