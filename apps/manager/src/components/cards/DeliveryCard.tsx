import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MapPin, Clock, User, Package, ChevronRight } from 'lucide-react-native';

export type DeliveryStatus = 'pending' | 'in_transit' | 'delivered' | 'failed';

interface DeliveryCardProps {
  id: string;
  status: DeliveryStatus;
  address: string;
  customerName: string;
  driverName?: string;
  estimatedTime?: string;
  onPress?: () => void;
}

export const DeliveryCard: React.FC<DeliveryCardProps> = ({
  id,
  status,
  address,
  customerName,
  driverName,
  estimatedTime,
  onPress,
}) => {
  const getStatusColor = () => {
    switch (status) {
      case 'pending':
        return 'text-amber-500';
      case 'in_transit':
        return 'text-blue-500';
      case 'delivered':
        return 'text-green-500';
      case 'failed':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  const getStatusBgColor = () => {
    switch (status) {
      case 'pending':
        return 'bg-amber-100';
      case 'in_transit':
        return 'bg-blue-100';
      case 'delivered':
        return 'bg-green-100';
      case 'failed':
        return 'bg-red-100';
      default:
        return 'bg-gray-100';
    }
  };

  return (
    <TouchableOpacity
      className="bg-white rounded-xl p-4 m-2 shadow-sm border border-gray-100"
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View className="flex-row justify-between items-start mb-3">
        <View className="flex-row items-center gap-2">
          <View className={`p-1.5 rounded-full ${getStatusBgColor()}`}>
            <Package size={16} className={getStatusColor().replace('text-', 'color-')} color={getStatusColor().includes('amber') ? '#f59e0b' : getStatusColor().includes('blue') ? '#3b82f6' : getStatusColor().includes('green') ? '#22c55e' : getStatusColor().includes('red') ? '#ef4444' : '#6b7280'} />
          </View>
          <Text className={`text-xs font-bold uppercase ${getStatusColor()}`}>
            {status.replace('_', ' ')}
          </Text>
        </View>
        {estimatedTime && (
          <View className="flex-row items-center gap-1">
            <Clock size={12} color="#6b7280" />
            <Text className="text-gray-500 text-xs">{estimatedTime}</Text>
          </View>
        )}
      </View>

      <View className="mb-3">
        <Text className="text-base font-semibold text-slate-800 mb-1">{customerName}</Text>
        <View className="flex-row items-center gap-1.5">
          <MapPin size={14} color="#94a3b8" />
          <Text className="text-slate-500 text-sm flex-1" numberOfLines={1}>
            {address}
          </Text>
        </View>
      </View>

      {driverName && (
        <View className="flex-row items-center justify-between pt-3 border-t border-gray-100">
          <View className="flex-row items-center gap-2">
            <View className="bg-slate-100 p-1 rounded-full">
              <User size={12} color="#475569" />
            </View>
            <Text className="text-slate-600 text-sm font-medium">{driverName}</Text>
          </View>
          <ChevronRight size={16} color="#cbd5e1" />
        </View>
      )}
    </TouchableOpacity>
  );
};

export default DeliveryCard;
