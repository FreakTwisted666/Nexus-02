import React from 'react';
import { Text, View } from 'react-native';

type Props = {
  visible: boolean;
  currentSpeed: number;
  currentHeading: number;
  lastUpdateTime: number | null;
  formatTime: (timestamp: number) => string;
};

export function GpsTrackingCard({
  visible,
  currentSpeed,
  currentHeading,
  lastUpdateTime,
  formatTime,
}: Props) {
  if (!visible) {
    return null;
  }

  return (
    <View className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 mb-6">
      <Text className="text-slate-900 text-lg font-bold mb-4">GPS Tracking</Text>
      <View className="flex-row justify-between mb-2">
        <Text className="text-slate-600 text-sm">Speed:</Text>
        <Text className="text-slate-900 font-semibold">{currentSpeed.toFixed(1)} km/h</Text>
      </View>
      <View className="flex-row justify-between mb-2">
        <Text className="text-slate-600 text-sm">Heading:</Text>
        <Text className="text-slate-900 font-semibold">{currentHeading.toFixed(0)}°</Text>
      </View>
      <View className="flex-row justify-between">
        <Text className="text-slate-600 text-sm">Last Update:</Text>
        <Text className="text-slate-900 font-semibold">
          {lastUpdateTime ? formatTime(lastUpdateTime) : '--'}
        </Text>
      </View>
    </View>
  );
}

