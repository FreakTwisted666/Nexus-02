import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Clock, MapPin, Navigation, Route as RouteIcon, Wifi, WifiOff } from 'lucide-react-native';

import type { RouteStop } from './types';

type Props = {
  isRouteActive: boolean;
  isOnline: boolean;
  currentStopIndex: number;
  totalStops: number;
  currentStop: RouteStop | undefined;
  distanceToNextStop: number;
  etaToNextStop: string;
  formatDistance: (meters: number) => string;
  onStartRoute: () => void;
  onNavigate: () => void;
};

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
}: Props) {
  return (
    <View className="bg-slate-900 p-6 rounded-3xl mb-6 shadow-lg">
      <View className="flex-row justify-between items-center mb-4">
        <View className="bg-primary px-3 py-1 rounded-full">
          <Text className="text-white text-[10px] font-bold uppercase">
            {isRouteActive ? 'On Route' : 'Ready'}
          </Text>
        </View>
        <View className="flex-row items-center">
          {isOnline ? <Wifi size={16} color="#10B981" /> : <WifiOff size={16} color="#F59E0B" />}
          <Text className="text-slate-400 text-xs font-medium ml-2">
            Stops: {currentStopIndex + 1}/{totalStops}
          </Text>
        </View>
      </View>

      {currentStop && (
        <>
          <Text className="text-white text-2xl font-bold mb-2">Next Stop</Text>
          <View className="flex-row items-start mb-4">
            <MapPin size={20} color="#0EA5E9" style={{ marginTop: 2 }} />
            <View className="ml-3 flex-1">
              <Text className="text-white font-semibold">{currentStop.address}</Text>
              <Text className="text-slate-400 text-sm">Customer: {currentStop.customerName}</Text>
            </View>
          </View>

          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <RouteIcon size={18} color="#10B981" />
              <Text className="text-secondary font-medium ml-2">
                {formatDistance(distanceToNextStop)} away
              </Text>
            </View>
            <View className="flex-row items-center">
              <Clock size={18} color="#10B981" />
              <Text className="text-secondary font-medium ml-2">ETA: {etaToNextStop}</Text>
            </View>
          </View>

          {!isRouteActive ? (
            <TouchableOpacity
              className="bg-primary py-4 rounded-2xl flex-row justify-center items-center"
              onPress={onStartRoute}
            >
              <Navigation size={20} color="white" />
              <Text className="text-white font-bold ml-2">Start Route</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              className="bg-secondary py-4 rounded-2xl flex-row justify-center items-center"
              onPress={onNavigate}
            >
              <Navigation size={20} color="white" />
              <Text className="text-white font-bold ml-2">Navigate</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
}

