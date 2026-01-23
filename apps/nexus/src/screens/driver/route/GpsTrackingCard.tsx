/**
 * NEXUS Driver App - Route GPS Tracking Card Component
 *
 * Displays real-time GPS tracking information including speed, heading,
 * and last update time during active route navigation.
 *
 * @module src/screens/driver/route/GpsTrackingCard
 */

import React from 'react';
import { View, Text } from 'react-native';
import { Navigation, Clock, Activity } from 'lucide-react-native';
import type { GPSTrackingStatus } from './types';

// Props interface
interface GpsTrackingCardProps {
  visible: boolean;
  currentSpeed: number;
  currentHeading: number;
  lastUpdateTime?: number;
  formatTime: (timestamp?: number) => string;
}

/**
 * GPS Tracking Card Component
 *
 * @param props - Component props
 * @returns JSX component
 */
export function GpsTrackingCard({
  visible,
  currentSpeed,
  currentHeading,
  lastUpdateTime,
  formatTime,
}: GpsTrackingCardProps) {
  if (!visible) return null;

  /**
   * Convert heading degrees to compass direction
   */
  const getCompassDirection = (heading: number): string => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(heading / 45) % 8;
    return directions[index];
  };

  return (
    <View
      className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 mb-6"
      testID="gps-tracking-card"
    >
      {/* Header */}
      <View className="flex-row items-center mb-4">
        <Navigation size={20} color="#0EA5E9" />
        <Text className="text-slate-900 text-lg font-bold ml-2">GPS Tracking</Text>
        <View className="ml-auto flex-row items-center bg-secondary/10 px-3 py-1 rounded-full">
          <View className="w-2 h-2 rounded-full bg-secondary mr-2 animate-pulse" />
          <Text className="text-secondary text-xs font-bold">Active</Text>
        </View>
      </View>

      {/* Stats Grid */}
      <View className="flex-row space-x-4">
        {/* Speed */}
        <View className="flex-1 bg-slate-50 p-4 rounded-2xl">
          <View className="flex-row items-center mb-2">
            <Activity size={16} color="#64748b" />
            <Text className="text-slate-500 text-xs ml-1">Speed</Text>
          </View>
          <Text className="text-slate-900 text-2xl font-bold">
            {Math.round(currentSpeed)}
          </Text>
          <Text className="text-slate-500 text-sm">km/h</Text>
        </View>

        {/* Heading */}
        <View className="flex-1 bg-slate-50 p-4 rounded-2xl">
          <View className="flex-row items-center mb-2">
            <Navigation size={16} color="#64748b" />
            <Text className="text-slate-500 text-xs ml-1">Heading</Text>
          </View>
          <Text className="text-slate-900 text-2xl font-bold">
            {getCompassDirection(currentHeading)}
          </Text>
          <Text className="text-slate-500 text-sm">{Math.round(currentHeading)}°</Text>
        </View>
      </View>

      {/* Last Update */}
      {lastUpdateTime && (
        <View className="flex-row items-center justify-between mt-4 pt-4 border-t border-slate-100">
          <View className="flex-row items-center">
            <Clock size={16} color="#64748b" />
            <Text className="text-slate-500 text-xs ml-2">Last update</Text>
          </View>
          <Text className="text-slate-700 text-xs font-medium">
            {formatTime(lastUpdateTime)}
          </Text>
        </View>
      )}
    </View>
  );
}
