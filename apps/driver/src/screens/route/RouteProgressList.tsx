import React from 'react';
import { Text, View } from 'react-native';
import { CheckCircle, Navigation } from 'lucide-react-native';

import type { RouteStop } from './types';

type Props = {
  stops: RouteStop[];
  currentStopIndex: number;
};

export function RouteProgressList({ stops, currentStopIndex }: Props) {
  return (
    <View className="mt-6">
      <Text className="text-slate-900 text-lg font-bold mb-4">Route Progress</Text>
      {stops.map((stop, index) => (
        <View
          key={stop.id}
          className={`flex-row items-center mb-4 ${index === currentStopIndex ? 'opacity-100' : 'opacity-50'}`}
        >
          <View
            className={`w-10 h-10 rounded-full items-center justify-center ${
              stop.status === 'completed'
                ? 'bg-secondary'
                : stop.status === 'in_progress'
                ? 'bg-primary'
                : 'bg-slate-300'
            }`}
          >
            <Text className="text-white font-bold">{index + 1}</Text>
          </View>
          <View className="ml-3 flex-1">
            <Text className="text-slate-900 font-semibold">{stop.customerName}</Text>
            <Text className="text-slate-500 text-sm">{stop.address}</Text>
          </View>
          {stop.status === 'completed' && <CheckCircle size={24} color="#10B981" />}
          {stop.status === 'in_progress' && <Navigation size={24} color="#0EA5E9" />}
        </View>
      ))}
    </View>
  );
}

