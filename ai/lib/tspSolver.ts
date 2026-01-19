/**
 * TSP Solver
 *
 * Traveling Salesman Problem solver for route optimization.
 * Uses nearest neighbor heuristic with 2-opt improvement.
 *
 * @module ai/lib/tspSolver
 */

/**
 * Represents a geographical location.
 */
export interface Location {
  lat: number;
  lng: number;
  id: string;
}

/**
 * Matrix storing distances and durations between all pairs of locations.
 * Key is location ID.
 */
export interface DistanceMatrix {
  [from: string]: { [to: string]: { distance: number; duration: number } };
}

/**
 * Calculate distance between two coordinates using Haversine formula.
 *
 * @param lat1 - Latitude of first coordinate
 * @param lng1 - Longitude of first coordinate
 * @param lat2 - Latitude of second coordinate
 * @param lng2 - Longitude of second coordinate
 * @returns Distance in meters
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Estimate travel time in minutes based on distance.
 * Assumes average speed of 25 km/h for Manila traffic.
 *
 * @param distanceMeters - Distance in meters
 * @returns Estimated duration in minutes
 */
export function estimateDuration(distanceMeters: number): number {
  const avgSpeedKmH = 25; // Conservative for Manila traffic
  return (distanceMeters / 1000 / avgSpeedKmH) * 60;
}

/**
 * Build distance matrix for all location pairs using Haversine formula.
 *
 * @param locations - Array of locations to process
 * @returns Matrix containing distance and duration for each pair
 */
export function buildDistanceMatrix(locations: Location[]): DistanceMatrix {
  const matrix: DistanceMatrix = {};

  for (const from of locations) {
    matrix[from.id] = {};
    for (const to of locations) {
      if (from.id !== to.id) {
        const distance = haversineDistance(from.lat, from.lng, to.lat, to.lng);
        matrix[from.id][to.id] = {
          distance,
          duration: estimateDuration(distance),
        };
      }
    }
  }

  return matrix;
}

/**
 * Nearest Neighbor TSP heuristic.
 * Provides a quick initial solution with O(n²) complexity.
 *
 * @param start - Starting location
 * @param locations - List of locations to visit
 * @param matrix - Pre-calculated distance matrix
 * @returns Ordered array of location IDs
 */
export function nearestNeighborTSP(
  start: Location,
  locations: Location[],
  matrix: DistanceMatrix
): string[] {
  const visited = new Set<string>();
  const route: string[] = [];
  let current = start;

  while (route.length < locations.length) {
    visited.add(current.id);
    
    let nearest: Location | null = null;
    let nearestDistance = Infinity;

    for (const loc of locations) {
      if (!visited.has(loc.id)) {
        const dist = matrix[current.id]?.[loc.id]?.distance ?? Infinity;
        if (dist < nearestDistance) {
          nearestDistance = dist;
          nearest = loc;
        }
      }
    }

    if (nearest) {
      route.push(nearest.id);
      current = nearest;
    }
  }

  return route;
}

/**
 * 2-opt improvement algorithm.
 * Iteratively improves route by reversing segments to eliminate crossovers.
 * Complexity: O(n²) per iteration.
 *
 * @param route - Initial order of location IDs
 * @param matrix - Distance matrix
 * @param maxIterations - Maximum refinement iterations (default: 100)
 * @returns Optimized array of location IDs
 */
export function twoOptImprove(
  route: string[],
  matrix: DistanceMatrix,
  maxIterations: number = 100
): string[] {
  let improved = true;
  let iterations = 0;
  let bestRoute = [...route];

  while (improved && iterations < maxIterations) {
    improved = false;
    iterations++;

    for (let i = 0; i < bestRoute.length - 1; i++) {
      for (let j = i + 2; j < bestRoute.length; j++) {
        const newRoute = twoOptSwap(bestRoute, i, j);
        
        if (calculateRouteDistance(newRoute, matrix) < calculateRouteDistance(bestRoute, matrix)) {
          bestRoute = newRoute;
          improved = true;
        }
      }
    }
  }

  return bestRoute;
}

/**
 * Perform 2-opt swap by reversing a segment of the route.
 */
function twoOptSwap(route: string[], i: number, j: number): string[] {
  const newRoute = route.slice(0, i + 1);
  const reversed = route.slice(i + 1, j + 1).reverse();
  const remaining = route.slice(j + 1);
  return [...newRoute, ...reversed, ...remaining];
}

/**
 * Calculate total route distance in meters.
 *
 * @param route - Ordered array of location IDs
 * @param matrix - Distance matrix
 * @returns Total distance
 */
export function calculateRouteDistance(
  route: string[],
  matrix: DistanceMatrix
): number {
  let total = 0;
  for (let i = 0; i < route.length - 1; i++) {
    total += matrix[route[i]]?.[route[i + 1]]?.distance ?? 0;
  }
  return total;
}

/**
 * Calculate total route duration in minutes.
 *
 * @param route - Ordered array of location IDs
 * @param matrix - Distance matrix
 * @returns Total duration
 */
export function calculateRouteDuration(
  route: string[],
  matrix: DistanceMatrix
): number {
  let total = 0;
  for (let i = 0; i < route.length - 1; i++) {
    total += matrix[route[i]]?.[route[i + 1]]?.duration ?? 0;
  }
  return total;
}

/**
 * Main TSP solver function.
 * Combines nearest neighbor heuristic with 2-opt improvement.
 *
 * @param start - Starting location object
 * @param destinations - Array of destination location objects
 * @returns Object containing the optimized order and totals
 */
export function solveTSP(
  start: Location,
  destinations: Location[]
): {
  order: string[];
  totalDistance: number;
  totalDuration: number;
} {
  // Include start in matrix calculation
  const allLocations = [start, ...destinations];
  const matrix = buildDistanceMatrix(allLocations);

  // Get initial solution with nearest neighbor
  const initialRoute = nearestNeighborTSP(start, destinations, matrix);

  // Improve with 2-opt
  const optimizedRoute = twoOptImprove(initialRoute, matrix);

  // Calculate metrics for optimized route
  const fullRoute = [start.id, ...optimizedRoute];
  const totalDistance = calculateRouteDistance(fullRoute, matrix);
  const totalDuration = calculateRouteDuration(fullRoute, matrix);

  return {
    order: optimizedRoute,
    totalDistance,
    totalDuration,
  };
}

/**
 * Sort destinations by priority and time window end.
 *
 * @param destinations - Destinations with priority and optional time windows
 * @returns Ordered array of location IDs
 */
export function prioritySort(
  destinations: Array<{
    id: string;
    priority: string;
    timeWindow?: { start: number; end: number };
  }>
): string[] {
  const priorityWeight: Record<string, number> = {
    urgent: 4,
    high: 3,
    medium: 2,
    low: 1,
  };

  return destinations
    .sort((a, b) => {
      // First by priority
      const priorityDiff =
        (priorityWeight[b.priority] || 1) - (priorityWeight[a.priority] || 1);
      if (priorityDiff !== 0) {return priorityDiff;}

      // Then by time window end (earlier deadlines first)
      const aEnd = a.timeWindow?.end ?? Infinity;
      const bEnd = b.timeWindow?.end ?? Infinity;
      return aEnd - bEnd;
    })
    .map((d) => d.id);
}

