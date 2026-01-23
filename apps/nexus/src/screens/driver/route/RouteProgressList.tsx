/**
 * NEXUS Driver App - Route Progress List Component
 *
 * Displays all route stops in a vertical list with status indicators.
 * Shows progress through the route with visual connecting lines.
 *
 * @module src/screens/driver/route/RouteProgressList
 */

import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { MapPin, Package, CheckCircle, Clock } from 'lucide-react-native';
import type { RouteStop, RouteStopStatus } from './types';

// Props interface
interface RouteProgressListProps {
  stops: RouteStop[];
  currentStopIndex: number;
}

/**
 * Get status icon component for a stop
 */
const getStatusIcon = (status: RouteStopStatus, isCurrent: boolean) => {
  if (status === 'completed') {
    return <CheckCircle size={20} color="#10B981" />;
  }
  if (isCurrent) {
    return (
      <View className="w-5 h-5 rounded-full border-2 border-primary bg-primary/20" />
    );
  }
  return <Clock size={20} color="#94a3b8" />;
};

/**
 * Get status color for a stop
 */
const getStatusColor = (status: RouteStopStatus, isCurrent: boolean): string => {
  if (status === 'completed') return 'border-secondary';
  if (isCurrent) return 'border-primary';
  return 'border-slate-300';
};

/**
 * Route Progress List Component
 *
 * @param props - Component props
 * @returns JSX component
 */
export function RouteProgressList({ stops, currentStopIndex }: RouteProgressListProps) {
  if (stops.length === 0) return null;

  return (
    <View className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100" testID="route-progress-list">
      {/* Header */}
      <Text className="text-slate-900 text-lg font-bold mb-4">Delivery Stops</Text>

      {/* Stops List */}
      <ScrollView className="max-h-80" showsVerticalScrollIndicator={false}>
        {stops.map((stop, index) => {
          const isCurrent = index === currentStopIndex;
          const isPast = index < currentStopIndex;
          const statusColor = getStatusColor(stop.status, isCurrent);

          return (
            <View key={stop.id} className="mb-4 last:mb-0">
              <View className="flex-row">
                {/* Icon Column */}
                <View className="items-center mr-3">
                  <View
                    className={`w-10 h-10 rounded-full border-2 ${statusColor} bg-white items-center justify-center`}
                  >
                    {getStatusIcon(stop.status, isCurrent)}
                  </View>
                  {/* Connector Line */}
                  {index < stops.length - 1 && (
                    <View
                      className={`w-0.5 ${
                        isPast ? 'bg-secondary' : 'bg-slate-200'
                      }`}
                      style={{ height: 40 }}
                    />
                  )}
                </View>

                {/* Content Column */}
                <View className="flex-1 pb-4">
                  {/* Customer Name */}
                  <Text
                    className={`font-bold ${
                      isCurrent ? 'text-primary' : isPast ? 'text-slate-500' : 'text-slate-900'
                    }`}
                  >
                    {stop.customerName}
                  </Text>

                  {/* Address */}
                  <View className="flex-row items-start mt-1">
                    <MapPin size={14} color="#94a3b8" />
                    <Text className="text-slate-600 text-xs ml-1 flex-1">{stop.address}</Text>
                  </View>

                  {/* Package Info */}
                  <View className="flex-row items-center mt-2">
                    <Package size={14} color="#94a3b8" />
                    <Text className="text-slate-500 text-xs ml-1">
                      {stop.packageDetails.description}
                    </Text>
                    {stop.packageDetails.requiresSignature && (
                      <View className="bg-warning/10 px-2 py-0.5 rounded ml-2">
                        <Text className="text-warning text-[10px] font-bold">SIG</Text>
                      </View>
                    )}
                  </View>

                  {/* Status Badge */}
                  {stop.status === 'completed' && (
                    <View className="bg-secondary/10 self-start px-2 py-1 rounded-full mt-2">
                      <Text className="text-secondary text-xs font-bold">Completed</Text>
                    </View>
                  )}
                  {isCurrent && (
                    <View className="bg-primary/10 self-start px-2 py-1 rounded-full mt-2">
                      <Text className="text-primary text-xs font-bold">Current Stop</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Summary */}
      <View className="mt-4 pt-4 border-t border-slate-100 flex-row items-center justify-between">
        <Text className="text-slate-600 text-sm">
          {stops.filter(s => s.status === 'completed').length} of {stops.length} completed
        </Text>
        <Text className="text-primary text-sm font-bold">
          {Math.round((stops.filter(s => s.status === 'completed').length / stops.length) * 100)}%
        </Text>
      </View>
    </View>
  );
}
