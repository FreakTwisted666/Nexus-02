/**
 * NEXUS Driver App - Route Shipment Details Card Component
 *
 * Displays detailed information about the current delivery shipment
 * including package details, delivery instructions, and customer info.
 *
 * @module src/screens/driver/route/ShipmentDetailsCard
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Package, Phone, User, FileText, Weight } from 'lucide-react-native';
import type { RouteStop } from './types';

// Props interface
interface ShipmentDetailsCardProps {
  currentStop?: RouteStop;
}

/**
 * Shipment Details Card Component
 *
 * @param props - Component props
 * @returns JSX component
 */
export function ShipmentDetailsCard({ currentStop }: ShipmentDetailsCardProps) {
  if (!currentStop) return null;

  return (
    <View
      className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 mb-6"
      testID="shipment-details-card"
    >
      {/* Header */}
      <View className="flex-row items-center mb-4">
        <Package size={20} color="#0EA5E9" />
        <Text className="text-slate-900 text-lg font-bold ml-2">Shipment Details</Text>
      </View>

      {/* Customer Info */}
      <View className="bg-slate-50 p-4 rounded-2xl mb-4">
        <View className="flex-row items-center mb-3">
          <User size={16} color="#64748b" />
          <Text className="text-slate-700 font-medium ml-2">Customer</Text>
        </View>
        <Text className="text-slate-900 text-lg font-semibold mb-1">
          {currentStop.customerName}
        </Text>
        <View className="flex-row items-center">
          <Phone size={14} color="#0EA5E9" />
          <Text className="text-primary text-sm ml-1">+63 9XX XXX XXXX</Text>
        </View>
      </View>

      {/* Package Info */}
      <View className="bg-slate-50 p-4 rounded-2xl mb-4">
        <View className="flex-row items-center mb-3">
          <Package size={16} color="#64748b" />
          <Text className="text-slate-700 font-medium ml-2">Package</Text>
        </View>
        <Text className="text-slate-900 mb-2">{currentStop.packageDetails.description}</Text>

        <View className="flex-row items-center space-x-4">
          <View className="flex-row items-center">
            <Weight size={14} color="#64748b" />
            <Text className="text-slate-600 text-xs ml-1">
              {currentStop.packageDetails.weight} kg
            </Text>
          </View>

          {currentStop.packageDetails.requiresSignature && (
            <View className="bg-warning/10 px-2 py-1 rounded-full">
              <Text className="text-warning text-[10px] font-bold">Signature Required</Text>
            </View>
          )}
        </View>

        {currentStop.packageDetails.dimensions && (
          <Text className="text-slate-500 text-xs mt-2">
            {currentStop.packageDetails.dimensions.length}L × {currentStop.packageDetails.dimensions.width}W × {currentStop.packageDetails.dimensions.height}H cm
          </Text>
        )}
      </View>

      {/* Delivery Instructions */}
      {currentStop.instructions && (
        <View className="bg-primary/5 p-4 rounded-2xl border border-primary/10">
          <View className="flex-row items-center mb-2">
            <FileText size={16} color="#0EA5E9" />
            <Text className="text-primary font-medium ml-2">Delivery Instructions</Text>
          </View>
          <Text className="text-slate-700 text-sm">{currentStop.instructions}</Text>
        </View>
      )}

      {/* Call Customer Button */}
      <TouchableOpacity
        className="flex-row items-center justify-center py-3 mt-4 bg-primary/10 rounded-xl border border-primary/20"
        testID="call-customer-button"
      >
        <Phone size={18} color="#0EA5E9" />
        <Text className="text-primary font-bold ml-2">Call Customer</Text>
      </TouchableOpacity>
    </View>
  );
}
