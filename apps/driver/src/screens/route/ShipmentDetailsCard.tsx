import React from 'react';
import { Text, View } from 'react-native';
import { AlertTriangle, Package } from 'lucide-react-native';

import type { RouteStop } from './types';

type Props = {
  currentStop: RouteStop | undefined;
};

export function ShipmentDetailsCard({ currentStop }: Props) {
  if (!currentStop) {
    return null;
  }

  return (
    <View className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 mb-6">
      <Text className="text-slate-900 text-lg font-bold mb-4">Shipment Details</Text>
      <View className="flex-row items-center mb-4">
        <Package size={24} color="#64748b" />
        <View className="ml-4 flex-1">
          <Text className="text-slate-900 font-bold">
            {currentStop.packageDetails.description || 'Standard Parcel'}
          </Text>
          <Text className="text-slate-500 text-sm">
            Weight: {currentStop.packageDetails.weight} kg | ID: {currentStop.shipmentId}
          </Text>
        </View>
      </View>

      {currentStop.packageDetails.requiresSignature && (
        <View className="bg-warning/10 p-3 rounded-xl flex-row items-center mb-4 border border-warning/20">
          <AlertTriangle size={18} color="#F59E0B" />
          <Text className="text-warning font-medium ml-2 text-sm">Signature Required</Text>
        </View>
      )}

      {currentStop.instructions && (
        <View className="border-t border-slate-100 pt-4">
          <Text className="text-slate-400 text-xs font-bold uppercase mb-1">
            Special Instructions
          </Text>
          <Text className="text-slate-600 text-sm">{currentStop.instructions}</Text>
        </View>
      )}
    </View>
  );
}

