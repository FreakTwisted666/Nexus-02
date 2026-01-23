/**
 * NEXUS Driver App - Route Header Component
 *
 * Header component for route screen displaying current stop info,
 * ETA, and action buttons (start route, navigate).
 *
 * @module src/screens/driver/route/RouteHeader
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MapPin, Clock, Navigation, Play, WifiOff, Wifi } from 'lucide-react-native';
import type { RouteStop } from './types';

// Props interface
interface RouteHeaderProps {
  isRouteActive: boolean;
  isOnline: boolean;
  currentStopIndex: number;
  totalStops: number;
  currentStop?: RouteStop;
  distanceToNextStop: number;
  etaToNextStop: string;
  formatDistance: (meters: number) => string;
  onStartRoute: () => void;
  onNavigate: () => void;
}

/**
 * Route Header Component
 *
 * @param props - Component props
 * @returns JSX component
 */
export function RouteHeader({
  isRouteActive,
  isOnline,
  currentStopIndex,
  totalStops,
  currentStop,
  distanceToNextStop,
  etaToNextStop,
  formatDistance,
  onStartRoute,
  onNavigate,
}: RouteHeaderProps) {
  return (
    <View className="bg-slate-900 p-5 rounded-3xl mb-6 shadow-lg" testID="route-header">
      {/* Top Row - Status and Network */}
      <View className="flex-row items-center justify-between mb-4">
        {/* Stop Progress */}
        <View className="flex-row items-center">
          <View className="bg-primary px-3 py-1 rounded-full">
            <Text className="text-white text-sm font-bold">
              {currentStopIndex + 1} / {totalStops}
            </Text>
          </View>
          <Text className="text-slate-400 text-sm ml-2">stops</Text>
        </View>

        {/* Network Status */}
        <View className="flex-row items-center">
          {isOnline ? (
            <Wifi size={18} color="#10B981" />
          ) : (
            <WifiOff size={18} color="#F59E0B" />
          )}
          <Text className={`text-sm ml-1 ${isOnline ? 'text-secondary' : 'text-warning'}`}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>
      </View>

      {/* Current Stop Info */}
      {currentStop && (
        <>
          <View className="mb-4">
            <Text className="text-white text-xl font-bold mb-1">
              {currentStop.customerName}
            </Text>
            <View className="flex-row items-start">
              <MapPin size={18} color="#0EA5E9" className="mt-0.5" />
              <Text className="text-slate-300 ml-2 flex-1 text-sm">
                {currentStop.address}
              </Text>
            </View>
          </View>

          {/* Route Stats - only show when active */}
          {isRouteActive && (
            <View className="flex-row space-x-4 mb-4">
              <View className="flex-row items-center">
                <Clock size={16} color="#F59E0B" />
                <Text className="text-slate-300 text-sm ml-2">{etaToNextStop} away</Text>
              </View>
              <View className="flex-row items-center">
                <Navigation size={16} color="#0EA5E9" />
                <Text className="text-slate-300 text-sm ml-2">
                  {formatDistance(distanceToNextStop)}
                </Text>
              </View>
            </View>
          )}
        </>
      )}

      {/* Action Buttons */}
      <View className="flex-row space-x-3">
        {!isRouteActive ? (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center py-4 bg-secondary rounded-2xl"
            onPress={onStartRoute}
            testID="start-route-button"
          >
            <Play size={20} color="white" fill="white" />
            <Text className="text-white font-bold ml-2">Start Route</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center py-4 bg-primary rounded-2xl"
            onPress={onNavigate}
            testID="open-navigation-button"
          >
            <Navigation size={20} color="white" />
            <Text className="text-white font-bold ml-2">Navigate</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
