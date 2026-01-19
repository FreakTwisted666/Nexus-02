/**
 * NEXUS Driver App - Route Screen
 *
 * Features:
 * - Map with route polyline and stop markers
 * - Turn-by-turn navigation directions
 * - Next stop card with customer details
 * - Offline support with route caching
 * - GPS tracking with background updates
 * - ETA and distance calculations
 *
 * @module src/screens/RouteScreen
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as Network from 'expo-network';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  WifiOff,
} from 'lucide-react-native';
import { useGPSTracking } from '../hooks/useGPSTracking';
import { OfflineStorageService } from '../services/offlineStorage';
import type { Route, Shipment, QueuedAction } from '../types';
import { GpsTrackingCard } from './route/GpsTrackingCard';
import { RouteHeader } from './route/RouteHeader';
import { RouteProgressList } from './route/RouteProgressList';
import { SecurityStatusCard } from './route/SecurityStatusCard';
import { ShipmentDetailsCard } from './route/ShipmentDetailsCard';
import { TurnByTurnCard } from './route/TurnByTurnCard';
import type { RouteStop, TurnInstruction } from './route/types';

// Constants
const ROUTE_CACHE_KEY = 'nexus_cached_route';
const GPS_UPDATE_INTERVAL = 10000; // 10 seconds
const GEOFENCE_RADIUS = 100; // meters
const NAVIGATION_UPDATE_INTERVAL = 5000; // 5 seconds

interface RouteScreenProps {
  route?: {
    params?: {
      routeId?: string;
      shipmentId?: string;
    };
  };
}

/**
 * Main Route Screen Component
 *
 * @param route - Navigation route params
 * @returns JSX component
 */
export default function RouteScreen({ route }: RouteScreenProps) {
  // State management
  const [routeData, setRouteData] = useState<Route | null>(null);
  const [stops, setStops] = useState<RouteStop[]>([]);
  const [currentStopIndex, setCurrentStopIndex] = useState<number>(0);
  const [isRouteActive, setIsRouteActive] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [offlineIndicator, setOfflineIndicator] = useState<boolean>(false);
  const [currentSpeed, setCurrentSpeed] = useState<number>(0);
  const [currentHeading, setCurrentHeading] = useState<number>(0);
  const [distanceToNextStop, setDistanceToNextStop] = useState<number>(0);
  const [etaToNextStop, setEtaToNextStop] = useState<string>('--');
  const [turnInstructions, setTurnInstructions] = useState<TurnInstruction[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isWithinGeofence, setIsWithinGeofence] = useState<boolean>(false);
  const [mockLocationDetected, setMockLocationDetected] = useState<boolean>(false);

  // Refs
  const navigationUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const etaCalculationRef = useRef<NodeJS.Timeout | null>(null);

  // GPS tracking hook (with mock client for now)
  const mockConvexClient = useRef<any>(null);
  const {
    isTracking,
    currentLocation,
    lastUpdateTime,
    error: gpsError,
    startTracking,
    stopTracking,
    getLatestLocation,
    requestPermissions,
  } = useGPSTracking(mockConvexClient.current, 'driver_123');

  /**
   * Initialize route data
   */
  useEffect(() => {
    initializeRoute();
  }, []);

  /**
   * Monitor network status
   */
  useEffect(() => {
    const checkNetworkStatus = async () => {
      try {
        const networkState = await Network.getNetworkStateAsync();
        const isConnected = networkState.isInternetReachable ?? false;
        setIsOnline(isConnected);
        setOfflineIndicator(!isConnected);
      } catch (err) {
        console.error('Failed to check network status:', err);
      }
    };

    checkNetworkStatus();
    const networkInterval = setInterval(checkNetworkStatus, 30000); // Check every 30s

    return () => clearInterval(networkInterval);
  }, []);

  /**
   * Initialize route from cache or API
   */
  const initializeRoute = async () => {
    setIsLoading(true);

    try {
      // Try to load from cache first
      const cachedRoute = await OfflineStorageService.getCachedRoute();

      if (cachedRoute) {
        setRouteData(cachedRoute);
        await loadRouteStops(cachedRoute);
        setIsLoading(false);
        return;
      }

      // If no cache, load from API (mock for now)
      await loadRouteFromAPI();
    } catch (error) {
      console.error('Failed to initialize route:', error);
      Alert.alert('Error', 'Failed to load route data');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Load route from API (mock implementation)
   */
  const loadRouteFromAPI = async () => {
    // Mock route data - in production, this would come from Convex
    const mockRoute: Route = {
      _id: 'route_123',
      driverId: 'driver_123',
      vehicleId: 'vehicle_123',
      status: 'active',
      shipmentIds: ['shipment_1', 'shipment_2', 'shipment_3'],
      optimizedOrder: [0, 1, 2],
      plannedRoute: {
        coordinates: [
          { lat: 14.5547, lng: 121.0244 }, // Makati
          { lat: 14.5665, lng: 121.0345 }, // BGC
          { lat: 14.5794, lng: 121.0456 }, // Quezon City
        ],
        distance: 15000, // 15km
        estimatedDuration: 1800, // 30 minutes
        generatedByAI: true,
      },
      actualRoute: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    setRouteData(mockRoute);
    await OfflineStorageService.cacheRoute(mockRoute);
    await loadRouteStops(mockRoute);
  };

  /**
   * Load route stops from route data
   */
  const loadRouteStops = async (route: Route) => {
    // Mock shipment data - in production, fetch from Convex
    const mockShipments: Shipment[] = [
      {
        _id: 'shipment_1',
        trackingNumber: 'NXS-001',
        customerName: 'Juan Dela Cruz',
        deliveryCoordinates: { lat: 14.5547, lng: 121.0244 },
        deliveryAddress: '123 Ayala Ave, Makati City',
        packageDetails: {
          weight: 2.5,
          requiresSignature: true,
          description: 'Electronics - Fragile',
        },
        status: 'pending',
      },
      {
        _id: 'shipment_2',
        trackingNumber: 'NXS-002',
        customerName: 'Maria Santos',
        deliveryCoordinates: { lat: 14.5665, lng: 121.0345 },
        deliveryAddress: '456 Bonifacio St, BGC, Taguig',
        packageDetails: {
          weight: 1.8,
          requiresSignature: false,
          description: 'Documents',
        },
        status: 'pending',
      },
      {
        _id: 'shipment_3',
        trackingNumber: 'NXS-003',
        customerName: 'Pedro Reyes',
        deliveryCoordinates: { lat: 14.5794, lng: 121.0456 },
        deliveryAddress: '789 Quezon Ave, Quezon City',
        packageDetails: {
          weight: 3.2,
          requiresSignature: true,
          description: 'Home Appliances',
        },
        status: 'pending',
      },
    ];

    const routeStops: RouteStop[] = mockShipments.map((shipment) => ({
      id: shipment._id,
      shipmentId: shipment._id,
      customerName: shipment.customerName,
      address: shipment.deliveryAddress,
      coordinates: shipment.deliveryCoordinates,
      packageDetails: shipment.packageDetails,
      instructions: 'Leave at reception if customer unavailable',
      status: 'pending',
    }));

    setStops(routeStops);
    await OfflineStorageService.cacheShipments(mockShipments);
  };

  /**
   * Start route navigation
   */
  const startRoute = async () => {
    try {
      // Request location permissions
      const permissionStatus = await requestPermissions();

      if (permissionStatus.status !== Location.PermissionStatus.GRANTED) {
        Alert.alert(
          'Permission Required',
          'Location permission is required for navigation'
        );
        return;
      }

      // Start GPS tracking
      await startTracking();

      // Mark route as active
      setIsRouteActive(true);

      // Start navigation updates
      startNavigationUpdates();

      // Update first stop to in_progress
      const updatedStops = [...stops];
      updatedStops[currentStopIndex].status = 'in_progress';
      setStops(updatedStops);

      Alert.alert('Route Started', 'Navigation active. Drive safely!');
    } catch (error) {
      console.error('Failed to start route:', error);
      Alert.alert('Error', 'Failed to start navigation');
    }
  };

  /**
   * Start navigation updates
   */
  const startNavigationUpdates = () => {
    // Update distance and ETA every 5 seconds
    navigationUpdateIntervalRef.current = setInterval(async () => {
      if (currentLocation && stops[currentStopIndex]) {
        await updateNavigationData();
      }
    }, NAVIGATION_UPDATE_INTERVAL);
  };

  /**
   * Update navigation data (distance, ETA, heading)
   */
  const updateNavigationData = async () => {
    if (!currentLocation || !stops[currentStopIndex]) {
      return;
    }

    const nextStop = stops[currentStopIndex];

    // Calculate distance to next stop
    const distance = calculateDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      nextStop.coordinates.lat,
      nextStop.coordinates.lng
    );

    setDistanceToNextStop(distance);

    // Check if within geofence
    const withinGeofence = distance <= GEOFENCE_RADIUS;
    setIsWithinGeofence(withinGeofence);

    // Calculate ETA (assuming average speed of 30 km/h in city traffic)
    const avgSpeed = 30 * 1000 / 3600; // 30 km/h in m/s
    const timeToStop = distance / avgSpeed; // seconds
    const etaMinutes = Math.ceil(timeToStop / 60);
    setEtaToNextStop(`${etaMinutes} min`);

    // Update speed and heading
    if (currentLocation.speed !== null) {
      setCurrentSpeed(currentLocation.speed * 3.6); // Convert m/s to km/h
    }

    if (currentLocation.heading !== null) {
      setCurrentHeading(currentLocation.heading);
    }

    // Generate turn instructions (simplified)
    generateTurnInstructions(currentLocation, nextStop.coordinates);
  };

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  const calculateDistance = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number => {
    const R = 6371e3; // Earth's radius in meters
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lng2 - lng1) * Math.PI) / 180;

    const a =
      Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  };

  /**
   * Generate turn instructions (simplified implementation)
   */
  const generateTurnInstructions = (
    current: { latitude: number; longitude: number },
    target: { lat: number; lng: number }
  ) => {
    // Simplified turn instructions
    // In production, use actual routing data from OpenRouteService
    const instructions: TurnInstruction[] = [
      {
        text: 'Head towards destination',
        distance: distanceToNextStop,
        type: 'straight',
      },
    ];

    setTurnInstructions(instructions);
  };

  /**
   * Complete delivery at current stop
   */
  const completeDelivery = async () => {
    const currentStop = stops[currentStopIndex];

    if (!currentStop) {
      return;
    }

    // Check if within geofence
    if (!isWithinGeofence) {
      Alert.alert(
        'Location Warning',
        `You are ${Math.round(distanceToNextStop)}m away from the delivery location. Please move closer before completing delivery.`,
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    // Queue delivery completion for sync
    const action: QueuedAction = {
      type: 'complete_delivery',
      shipmentId: currentStop.shipmentId,
      timestamp: Date.now(),
      data: {
        location: currentLocation
          ? {
              lat: currentLocation.latitude,
              lng: currentLocation.longitude,
              timestamp: Date.now(),
            }
          : undefined,
      },
    };

    await OfflineStorageService.queueAction(action);

    // Mark current stop as completed
    const updatedStops = [...stops];
    updatedStops[currentStopIndex].status = 'completed';
    setStops(updatedStops);

    // Move to next stop or complete route
    if (currentStopIndex < stops.length - 1) {
      const nextIndex = currentStopIndex + 1;
      setCurrentStopIndex(nextIndex);
      updatedStops[nextIndex].status = 'in_progress';
      setStops(updatedStops);

      Alert.alert(
        'Delivery Completed',
        `Moving to next stop: ${updatedStops[nextIndex].customerName}`
      );
    } else {
      // Route completed
      completeRoute();
    }
  };

  /**
   * Complete entire route
   */
  const completeRoute = async () => {
    setIsRouteActive(false);

    // Stop GPS tracking
    await stopTracking();

    // Clear navigation updates
    if (navigationUpdateIntervalRef.current) {
      clearInterval(navigationUpdateIntervalRef.current);
      navigationUpdateIntervalRef.current = null;
    }

    if (etaCalculationRef.current) {
      clearInterval(etaCalculationRef.current);
      etaCalculationRef.current = null;
    }

    Alert.alert(
      'Route Completed',
      'All deliveries completed. Great job!',
      [
        {
          text: 'OK',
          onPress: () => {
            // Navigate back to home or route list
            // In production: router.push('/home');
          },
        },
      ]
    );
  };

  /**
   * Open external navigation app
   */
  const openExternalNavigation = () => {
    const currentStop = stops[currentStopIndex];

    if (!currentStop) {
      return;
    }

    // Open in Google Maps or Waze
    const url = Platform.select({
      ios: `maps://app?daddr=${currentStop.coordinates.lat},${currentStop.coordinates.lng}`,
      android: `google.navigation:q=${currentStop.coordinates.lat},${currentStop.coordinates.lng}`,
    });

    if (url) {
      Alert.alert('Open Navigation', 'Open in external navigation app?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open',
          onPress: () => {
            // In production, use Linking.openURL(url)
            console.log('Opening navigation:', url);
          },
        },
      ]);
    }
  };

  /**
   * Format timestamp to readable time
   */
  const formatTime = (timestamp?: number): string => {
    if (!timestamp) return '--:--';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  /**
   * Format distance for display
   */
  const formatDistance = (meters: number): string => {
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
  };

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (navigationUpdateIntervalRef.current) {
        clearInterval(navigationUpdateIntervalRef.current);
      }
      if (etaCalculationRef.current) {
        clearInterval(etaCalculationRef.current);
      }
      stopTracking();
    };
  }, [stopTracking]);

  // Loading state
  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 justify-center items-center">
        <ActivityIndicator size="large" color="#0EA5E9" />
        <Text className="text-slate-600 mt-4 font-medium">Loading route...</Text>
      </SafeAreaView>
    );
  }

  const currentStop = stops[currentStopIndex];

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <ScrollView className="flex-1 px-4 py-6">
        {/* Offline Indicator */}
        {offlineIndicator && (
          <View className="bg-warning/20 p-3 rounded-2xl flex-row items-center mb-4 border border-warning/30">
            <WifiOff size={18} color="#F59E0B" />
            <Text className="text-warning font-medium ml-2 flex-1 text-sm">
              Offline Mode - Route cached, data will sync when connected
            </Text>
          </View>
        )}

        <RouteHeader
          isRouteActive={isRouteActive}
          isOnline={isOnline}
          currentStopIndex={currentStopIndex}
          totalStops={stops.length}
          currentStop={currentStop}
          distanceToNextStop={distanceToNextStop}
          etaToNextStop={etaToNextStop}
          formatDistance={formatDistance}
          onStartRoute={startRoute}
          onNavigate={openExternalNavigation}
        />

        <TurnByTurnCard
          visible={isRouteActive}
          instructions={turnInstructions}
          formatDistance={formatDistance}
        />

        <ShipmentDetailsCard currentStop={currentStop} />

        <GpsTrackingCard
          visible={Boolean(isRouteActive && currentLocation)}
          currentSpeed={currentSpeed}
          currentHeading={currentHeading}
          lastUpdateTime={lastUpdateTime}
          formatTime={formatTime}
        />

        <SecurityStatusCard mockLocationDetected={mockLocationDetected} gpsError={gpsError} />

        {/* Action Buttons */}
        {isRouteActive && currentStop && (
          <>
            <TouchableOpacity
              className={`py-5 rounded-3xl items-center shadow-lg ${
                isWithinGeofence ? 'bg-secondary' : 'bg-slate-400'
              }`}
              onPress={completeDelivery}
            >
              <Text className="text-white text-lg font-bold">Complete Delivery</Text>
            </TouchableOpacity>

            {!isWithinGeofence && (
              <Text className="text-center text-slate-500 text-sm mt-3">
                Move within {GEOFENCE_RADIUS}m of delivery location
              </Text>
            )}
          </>
        )}

        <RouteProgressList stops={stops} currentStopIndex={currentStopIndex} />
      </ScrollView>
    </SafeAreaView>
  );
}
