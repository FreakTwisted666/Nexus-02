/**
 * useGPSTracking Hook Usage Example
 *
 * This file demonstrates how to integrate the useGPSTracking hook
 * into a driver route screen for real-time GPS tracking.
 *
 * @module src/hooks/useGPSTracking.example
 */

import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useConvex } from 'convex/react';
import { useGPSTracking } from './useGPSTracking';

/**
 * Example Route Screen Component
 *
 * Demonstrates complete integration of GPS tracking hook with:
 * - Permission handling
 * - Tracking control
 * - Status display
 * - Error handling
 * - Offline queuing indicator
 */
export function RouteScreenExample() {
  const convex = useConvex();
  const [driverId, setDriverId] = useState<string | undefined>();

  // Initialize GPS tracking hook
  const {
    isTracking,
    currentLocation,
    lastUpdateTime,
    error,
    startTracking,
    stopTracking,
    getLatestLocation,
    requestPermissions,
    isOnline,
    queueSize,
  } = useGPSTracking(convex, driverId);

  const [isLoading, setIsLoading] = useState(false);
  const [routeActive, setRouteActive] = useState(false);

  /**
   * Handle route start with GPS tracking
   */
  const handleStartRoute = async () => {
    setIsLoading(true);

    try {
      // Step 1: Request permissions
      const permissionStatus = await requestPermissions();

      if (permissionStatus.status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Location access is required for route tracking. Please enable location permissions in Settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => {/* Open app settings */} },
          ]
        );
        setIsLoading(false);
        return;
      }

      // Step 2: Start GPS tracking
      await startTracking();

      // Step 3: Mark route as active
      setRouteActive(true);
      setIsLoading(false);

      Alert.alert('Success', 'GPS tracking started. You can now begin your route.');
    } catch (err) {
      setIsLoading(false);
      Alert.alert('Error', `Failed to start tracking: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  /**
   * Handle route completion with GPS cleanup
   */
  const handleCompleteRoute = async () => {
    setIsLoading(true);

    try {
      // Step 1: Stop GPS tracking
      await stopTracking();

      // Step 2: Mark route as inactive
      setRouteActive(false);
      setIsLoading(false);

      Alert.alert(
        'Route Completed',
        `GPS tracking stopped. ${queueSize > 0 ? `${queueSize} GPS points queued for sync.` : 'All GPS data synced.'}`
      );
    } catch (err) {
      setIsLoading(false);
      Alert.alert('Error', `Failed to stop tracking: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  /**
   * Handle manual location refresh
   */
  const handleRefreshLocation = async () => {
    setIsLoading(true);

    try {
      const location = await getLatestLocation();

      if (location) {
        Alert.alert(
          'Location Updated',
          `Lat: ${location.latitude.toFixed(6)}, Lng: ${location.longitude.toFixed(6)}\nAccuracy: ${location.accuracy.toFixed(0)}m`
        );
      } else {
        Alert.alert('Error', 'Failed to get current location');
      }

      setIsLoading(false);
    } catch (err) {
      setIsLoading(false);
      Alert.alert('Error', `Failed to refresh location: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  /**
   * Format timestamp for display
   */
  const formatTime = (timestamp: number | null): string => {
    if (!timestamp) return 'Never';

    const seconds = Math.floor((Date.now() - timestamp) / 1000);

    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    return `${Math.floor(seconds / 3600)}h ago`;
  };

  /**
   * Format coordinates for display
   */
  const formatCoordinates = (location: typeof currentLocation): string => {
    if (!location) return 'No location';

    return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
  };

  return (
    <View className="flex-1 bg-gray-50 p-4">
      {/* Header */}
      <View className="mb-6">
        <Text className="text-2xl font-bold text-gray-900">Route Tracking</Text>
        <Text className="text-sm text-gray-600">
          {routeActive ? 'Route in progress' : 'No active route'}
        </Text>
      </View>

      {/* Status Card */}
      <View className="bg-white rounded-lg p-4 mb-4 shadow-sm">
        <Text className="text-lg font-semibold text-gray-900 mb-2">GPS Status</Text>

        {/* Tracking Status */}
        <View className="flex-row items-center mb-2">
          <View className={`w-3 h-3 rounded-full mr-2 ${isTracking ? 'bg-green-500' : 'bg-gray-400'}`} />
          <Text className="text-sm text-gray-700">
            {isTracking ? 'Tracking Active' : 'Tracking Inactive'}
          </Text>
        </View>

        {/* Network Status */}
        <View className="flex-row items-center mb-2">
          <View className={`w-3 h-3 rounded-full mr-2 ${isOnline ? 'bg-green-500' : 'bg-orange-500'}`} />
          <Text className="text-sm text-gray-700">
            {isOnline ? 'Online' : 'Offline (queueing data)'}
          </Text>
        </View>

        {/* Location */}
        <View className="mb-2">
          <Text className="text-xs text-gray-500 uppercase">Location</Text>
          <Text className="text-sm text-gray-900 font-mono">
            {formatCoordinates(currentLocation)}
          </Text>
        </View>

        {/* Last Update */}
        <View className="mb-2">
          <Text className="text-xs text-gray-500 uppercase">Last Update</Text>
          <Text className="text-sm text-gray-900">
            {formatTime(lastUpdateTime)}
          </Text>
        </View>

        {/* Accuracy */}
        {currentLocation && (
          <View className="mb-2">
            <Text className="text-xs text-gray-500 uppercase">Accuracy</Text>
            <Text
              className={`text-sm font-medium ${
                currentLocation.accuracy < 20 ? 'text-green-600' :
                currentLocation.accuracy < 50 ? 'text-yellow-600' :
                'text-red-600'
              }`}
            >
              ±{currentLocation.accuracy.toFixed(0)}m
            </Text>
          </View>
        )}

        {/* Speed & Heading */}
        {currentLocation && currentLocation.speed !== null && (
          <View className="flex-row mb-2">
            <View className="flex-1">
              <Text className="text-xs text-gray-500 uppercase">Speed</Text>
              <Text className="text-sm text-gray-900">
                {(currentLocation.speed * 3.6).toFixed(1)} km/h
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-xs text-gray-500 uppercase">Heading</Text>
              <Text className="text-sm text-gray-900">
                {currentLocation.heading !== null ? `${currentLocation.heading.toFixed(0)}°` : 'N/A'}
              </Text>
            </View>
          </View>
        )}

        {/* Offline Queue Size */}
        {queueSize > 0 && (
          <View className="mt-2 p-2 bg-orange-50 rounded">
            <Text className="text-xs text-orange-700">
              {queueSize} GPS points queued for sync
            </Text>
          </View>
        )}

        {/* Error Display */}
        {error && (
          <View className="mt-2 p-2 bg-red-50 rounded">
            <Text className="text-xs text-red-700">{error}</Text>
          </View>
        )}
      </View>

      {/* Actions */}
      <View className="space-y-3">
        {/* Start Route Button */}
        {!routeActive && (
          <TouchableOpacity
            onPress={handleStartRoute}
            disabled={isLoading}
            className={`bg-primary-500 rounded-lg p-4 ${isLoading ? 'opacity-50' : ''}`}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white text-center font-semibold">Start Route</Text>
            )}
          </TouchableOpacity>
        )}

        {/* Complete Route Button */}
        {routeActive && (
          <TouchableOpacity
            onPress={handleCompleteRoute}
            disabled={isLoading}
            className={`bg-secondary-500 rounded-lg p-4 ${isLoading ? 'opacity-50' : ''}`}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white text-center font-semibold">Complete Route</Text>
            )}
          </TouchableOpacity>
        )}

        {/* Refresh Location Button */}
        <TouchableOpacity
          onPress={handleRefreshLocation}
          disabled={isLoading}
          className={`bg-gray-200 rounded-lg p-4 ${isLoading ? 'opacity-50' : ''}`}
        >
          {isLoading ? (
            <ActivityIndicator color="#374151" />
          ) : (
            <Text className="text-gray-900 text-center font-semibold">Refresh Location</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Info Section */}
      <View className="mt-6 p-4 bg-blue-50 rounded-lg">
        <Text className="text-sm font-semibold text-blue-900 mb-2">
          Tracking Information
        </Text>
        <Text className="text-xs text-blue-800">
          GPS updates every 30 seconds when tracking is active. Data is synced in real-time when online,
          or queued for automatic upload when connectivity is restored.
        </Text>
      </View>
    </View>
  );
}

/**
 * Custom Hook Wrapper Example
 *
 * Shows how to wrap useGPSTracking with app-specific logic
 */
export function useDriverGPS(driverId: string) {
  const convex = useConvex();

  const gpsTracking = useGPSTracking(convex, driverId);

  /**
   * Auto-start tracking on mount (optional)
   */
  useEffect(() => {
    const autoStart = async () => {
      const hasPermission = await gpsTracking.requestPermissions();
      if (hasPermission.status === 'granted') {
        await gpsTracking.startTracking();
      }
    };

    // Uncomment to auto-start tracking
    // autoStart();

    return () => {
      gpsTracking.stopTracking();
    };
  }, []);

  return {
    ...gpsTracking,
    // Add app-specific computed values
    hasGoodAccuracy: gpsTracking.currentLocation
      ? gpsTracking.currentLocation.accuracy < 50
      : false,
    isMoving: gpsTracking.currentLocation && gpsTracking.currentLocation.speed
      ? gpsTracking.currentLocation.speed > 1 // > 3.6 km/h
      : false,
  };
}

export default RouteScreenExample;
