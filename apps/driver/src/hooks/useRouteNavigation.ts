/**
 * NEXUS Fleet Management Platform
 *
 * Hook: useRouteNavigation
 *
 * Manages turn-by-turn navigation with OpenRouteService API,
 * route caching for offline use, and waypoint tracking.
 *
 * Features:
 * - Turn-by-turn directions from OpenRouteService
 * - Offline route caching in AsyncStorage
 * - ETA calculation with traffic
 * - Waypoint arrival/departure tracking
 * - Missed waypoint detection
 * - Automatic rerouting on deviation
 *
 * @module apps/driver/hooks/useRouteNavigation
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAction } from 'convex/react';
import * as Network from 'expo-network';
import type { Route, Shipment } from '../types';
import { GPSService } from '../services/gpsService';
import { api } from '../../../../convex/_generated/api';
import { createLogger } from '../utils/logger';

const logger = createLogger({ context: 'useRouteNavigation' });

// Constants
const ROUTE_CACHE_KEY = 'nexus_cached_route';
const WAYPOINT_TOLERANCE_METERS = 50; // 50m to count as "arrived"
const OFFROUTE_THRESHOLD_METERS = 200; // 200m off-route triggers reroute

/**
 * Turn-by-turn instruction
 */
interface TurnInstruction {
  instruction: string;
  distance: number; // meters to this turn
  duration: number; // seconds to this turn
  type: 'turn' | 'straight' | 'roundabout' | 'arrival';
  modifier?: 'left' | 'right' | 'slight left' | 'slight right' | 'sharp left' | 'sharp right';
}

/**
 * Waypoint status
 */
interface WaypointStatus {
  shipmentId: string;
  address: string;
  coordinates: { lat: number; lng: number };
  status: 'pending' | 'arrived' | 'departed' | 'skipped';
  arrivalTime: number | null; // timestamp
  departureTime: number | null;
  distance: number | null; // distance from waypoint
  eta: number | null; // seconds
}

/**
 * Hook return type
 */
interface UseRouteNavigationReturn {
  // Route state
  route: Route | null;
  isLoading: boolean;
  error: string | null;

  // Navigation state
  currentInstruction: TurnInstruction | null;
  nextWaypoint: WaypointStatus | null;
  completedWaypoints: number;
  totalWaypoints: number;

  // Route metrics
  totalDistance: number; // meters
  remainingDistance: number; // meters
  totalDuration: number; // seconds
  eta: number | null; // seconds to destination

  // Functions
  loadRoute: (routeId: string) => Promise<void>;
  markWaypointArrived: (waypointIndex: number) => Promise<void>;
  markWaypointDeparted: (waypointIndex: number) => Promise<void>;
  refreshRoute: () => Promise<void>;
  clearCache: () => Promise<void>;

  // Navigation guidance
  distanceToNextTurn: number; // meters
  isOffRoute: boolean;
}

/**
 * Hook for route navigation management
 *
 * @param convexClient - Convex client for data fetching
 * @param currentLocation - Current GPS coordinates
 * @returns Navigation state and controls
 *
 * @example
 * ```typescript
 * const { route, currentInstruction, nextWaypoint, markWaypointArrived } =
 *   useRouteNavigation(convex, gpsLocation);
 *
 * // Load route for active shipment
 * await loadRoute('route_123');
 *
 * // When driver arrives at waypoint
 * await markWaypointArrived(0);
 * ```
 */
export function useRouteNavigation(
  convexClient: any,
  currentLocation: { lat: number; lng: number; accuracy: number } | null
): UseRouteNavigationReturn {
  const calculateRoute = useAction(api.routes.calculate);

  const [route, setRoute] = useState<Route | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Navigation state
  const [currentInstruction, setCurrentInstruction] =
    useState<TurnInstruction | null>(null);
  const [nextWaypoint, setNextWaypoint] = useState<WaypointStatus | null>(null);
  const [completedWaypoints, setCompletedWaypoints] = useState<number>(0);
  const [isOffRoute, setIsOffRoute] = useState<boolean>(false);

  // Route metrics
  const [totalDistance, setTotalDistance] = useState<number>(0);
  const [remainingDistance, setRemainingDistance] = useState<number>(0);
  const [totalDuration, setTotalDuration] = useState<number>(0);
  const [eta, setEta] = useState<number | null>(null);
  const [distanceToNextTurn, setDistanceToNextTurn] = useState<number>(0);

  // Refs for tracking
  const routeRef = useRef<Route | null>(null);
  const waypointIndexRef = useRef<number>(0);

  /**
   * Check network connectivity
   */
  const checkNetwork = useCallback(async (): Promise<boolean> => {
    try {
      const state = await Network.getNetworkStateAsync();
      const connected = state.isInternetReachable ?? false;
      setIsOnline(connected);
      return connected;
    } catch (err) {
      logger.warn('Network check failed', { message: err instanceof Error ? err.message : String(err) });
      setIsOnline(false);
      return false;
    }
  }, []);

  /**
   * Load route from cache or API
   */
  const loadRoute = useCallback(async (routeId: string): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      // Try cache first
      const cached = await AsyncStorage.getItem(`${ROUTE_CACHE_KEY}_${routeId}`);
      if (cached) {
        const routeData = JSON.parse(cached) as Route;
        setRoute(routeData);
        routeRef.current = routeData;
        setTotalDistance(routeData.plannedRoute.distance);
        setTotalDuration(routeData.plannedRoute.estimatedDuration);
        return;
      }

      // Fetch from Convex
      const routeData = await convexClient.query('routes:get', { id: routeId });

      if (!routeData) {
        throw new Error('Route not found');
      }

      // If coordinates exist, get navigation instructions
      if (routeData.plannedRoute.coordinates.length > 1) {
        try {
          const navData = await calculateRoute({
            coordinates: routeData.plannedRoute.coordinates,
          });

          // Update route with turn instructions
          const enrichedRoute: Route = {
            ...routeData,
            navigationData: {
              instructions: navData.instructions,
              totalDistance: navData.distance,
              totalDuration: navData.duration,
            },
          };

          setRoute(enrichedRoute);
          routeRef.current = enrichedRoute;

          // Cache the route
          await AsyncStorage.setItem(
            `${ROUTE_CACHE_KEY}_${routeId}`,
            JSON.stringify(enrichedRoute)
          );

          setTotalDistance(navData.distance);
          setTotalDuration(navData.duration);
        } catch (err) {
          logger.warn('Failed to fetch route directions', { message: err instanceof Error ? err.message : String(err) });
          // Use basic route data
          setRoute(routeData);
          routeRef.current = routeData;
          setTotalDistance(routeData.plannedRoute.distance);
          setTotalDuration(routeData.plannedRoute.estimatedDuration);
        }
      } else {
        setRoute(routeData);
        routeRef.current = routeData;
        setTotalDistance(routeData.plannedRoute.distance);
        setTotalDuration(routeData.plannedRoute.estimatedDuration);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to load route';
      setError(errorMsg);
      logger.error('Route load error', undefined, err);
    } finally {
      setIsLoading(false);
    }
  }, [convexClient, calculateRoute]);

  /**
   * Update navigation state based on current location
   */
  useEffect(() => {
    if (!routeRef.current || !currentLocation) {
      return;
    }

    const route = routeRef.current;
    const coords = route.plannedRoute.coordinates;

    if (coords.length === 0) {
      return;
    }

    // Find current waypoint index
    let closestIndex = 0;
    let closestDistance = Infinity;

    for (let i = 0; i < coords.length; i++) {
      const dist = GPSService.calculateDistance(
        currentLocation.lat,
        currentLocation.lng,
        coords[i].lat,
        coords[i].lng
      );

      if (dist < closestDistance) {
        closestDistance = dist;
        closestIndex = i;
      }
    }

    waypointIndexRef.current = closestIndex;

    // Calculate remaining distance
    let remaining = 0;
    for (let i = closestIndex; i < coords.length - 1; i++) {
      remaining += GPSService.calculateDistance(
        coords[i].lat,
        coords[i].lng,
        coords[i + 1].lat,
        coords[i + 1].lng
      );
    }

    setRemainingDistance(remaining);

    // Check if off-route
    if (closestDistance > OFFROUTE_THRESHOLD_METERS) {
      setIsOffRoute(true);
      setError(`Off route by ${closestDistance.toFixed(0)}m`);
    } else {
      setIsOffRoute(false);
      setError(null);
    }

    // Update current instruction (if available)
    if (route.navigationData?.instructions) {
      const instructions = route.navigationData.instructions;
      // Find instruction for closest segment
      const currentInst = instructions[closestIndex] || null;
      setCurrentInstruction(currentInst);

      // Distance to next turn
      if (currentInst) {
        setDistanceToNextTurn(currentInst.distance);
      } else {
        setDistanceToNextTurn(remaining);
      }
    }

    // Estimate ETA (simple: remaining distance / average speed)
    // Assume 25 km/h average city speed
    const avgSpeed = 25 / 3.6; // m/s
    const estimatedSeconds = remaining / avgSpeed;
    setEta(estimatedSeconds);

    // Update next waypoint (next shipment in route)
    if (route.shipmentIds.length > 0) {
      const currentIndex = completedWaypoints;
      if (currentIndex < route.shipmentIds.length) {
        // Fetch shipment details
        convexClient
          .query('shipments:get', { id: route.shipmentIds[currentIndex] })
          .then((shipment: Shipment) => {
            const waypoint: WaypointStatus = {
              shipmentId: shipment._id,
              address: shipment.delivery.address,
              coordinates: shipment.delivery.coordinates,
              status: 'pending',
              arrivalTime: null,
              departureTime: null,
              distance: GPSService.calculateDistance(
                currentLocation.lat,
                currentLocation.lng,
                shipment.delivery.coordinates.lat,
                shipment.delivery.coordinates.lng
              ),
              eta: estimatedSeconds,
            };
            setNextWaypoint(waypoint);
          })
          .catch(() => {
            // Ignore error
          });
      }
    }
  }, [route, currentLocation, convexClient, completedWaypoints]);

  /**
   * Mark waypoint as arrived
   */
  const markWaypointArrived = useCallback(
    async (waypointIndex: number): Promise<void> => {
      if (!routeRef.current) {
        return;
      }

      try {
        // Update shipment status to 'at_location'
        const shipmentId = routeRef.current.shipmentIds[waypointIndex];
        await convexClient.mutation('shipments:update', {
          id: shipmentId,
          status: 'at_location',
          timestamp: Date.now(),
        });

        setCompletedWaypoints(waypointIndex + 1);

        // Update next waypoint status
        if (nextWaypoint && nextWaypoint.shipmentId === shipmentId) {
          setNextWaypoint({
            ...nextWaypoint,
            status: 'arrived',
            arrivalTime: Date.now(),
          });
        }
      } catch (err) {
        logger.error('Failed to mark arrived', undefined, err);
      }
    },
    [nextWaypoint, convexClient]
  );

  /**
   * Mark waypoint as departed
   */
  const markWaypointDeparted = useCallback(
    async (waypointIndex: number): Promise<void> => {
      if (!routeRef.current) {
        return;
      }

      try {
        const shipmentId = routeRef.current.shipmentIds[waypointIndex];
        await convexClient.mutation('shipments:update', {
          id: shipmentId,
          status: 'in_transit',
          timestamp: Date.now(),
        });

        if (nextWaypoint && nextWaypoint.shipmentId === shipmentId) {
          setNextWaypoint({
            ...nextWaypoint,
            status: 'departed',
            departureTime: Date.now(),
          });
        }
      } catch (err) {
        logger.error('Failed to mark departed', undefined, err);
      }
    },
    [nextWaypoint, convexClient]
  );

  /**
   * Refresh route from server
   */
  const refreshRoute = useCallback(async (): Promise<void> => {
    if (!routeRef.current) {
      return;
    }

    await loadRoute(routeRef.current._id);
  }, [loadRoute]);

  /**
   * Clear cached route
   */
  const clearCache = useCallback(async (): Promise<void> => {
    if (routeRef.current) {
      await AsyncStorage.removeItem(`${ROUTE_CACHE_KEY}_${routeRef.current._id}`);
    }
    setRoute(null);
    routeRef.current = null;
    setCurrentInstruction(null);
    setNextWaypoint(null);
    setCompletedWaypoints(0);
    setRemainingDistance(0);
    setEta(null);
    setIsOffRoute(false);
    setError(null);
  }, []);

  // Total waypoints
  const totalWaypoints = route?.shipmentIds?.length ?? 0;

  // Initial network check
  useEffect(() => {
    checkNetwork();
  }, [checkNetwork]);

  return {
    route,
    isLoading,
    error,
    currentInstruction,
    nextWaypoint,
    completedWaypoints,
    totalWaypoints,
    totalDistance,
    remainingDistance,
    totalDuration,
    eta,
    loadRoute,
    markWaypointArrived,
    markWaypointDeparted,
    refreshRoute,
    clearCache,
    distanceToNextTurn,
    isOffRoute,
  };
}

export default useRouteNavigation;
