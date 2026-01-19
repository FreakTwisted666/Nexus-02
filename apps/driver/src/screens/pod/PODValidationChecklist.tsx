import React from 'react';
import { Text, View } from 'react-native';
import { CheckCircle, MapPin, User } from 'lucide-react-native';

type Props = {
  hasPhoto: boolean;
  hasSignature: boolean;
  receiverName: string;
  withinGeofence: boolean;
  geofenceDetail?: string;
};

export function PODValidationChecklist({
  hasPhoto,
  hasSignature,
  receiverName,
  withinGeofence,
  geofenceDetail,
}: Props) {
  return (
    <View className="bg-slate-50 p-5 rounded-3xl border border-slate-200 mb-6">
      <Text className="text-slate-900 font-semibold mb-3">Validation Checklist</Text>

      <View className="space-y-3">
        <View className="flex-row items-center">
          <CheckCircle size={18} color={hasPhoto ? '#10B981' : '#94a3b8'} />
          <Text className={`ml-3 ${hasPhoto ? 'text-slate-700' : 'text-slate-500'}`}>
            Photo captured
          </Text>
        </View>

        <View className="flex-row items-center">
          <CheckCircle size={18} color={hasSignature ? '#10B981' : '#94a3b8'} />
          <Text className={`ml-3 ${hasSignature ? 'text-slate-700' : 'text-slate-500'}`}>
            Signature provided
          </Text>
        </View>

        <View className="flex-row items-center">
          <User size={18} color={receiverName.trim() ? '#10B981' : '#94a3b8'} />
          <Text
            className={`ml-3 ${receiverName.trim() ? 'text-slate-700' : 'text-slate-500'}`}
          >
            Receiver name entered
          </Text>
        </View>

        <View className="flex-row items-center">
          <MapPin size={18} color={withinGeofence ? '#10B981' : '#94a3b8'} />
          <Text className={`ml-3 ${withinGeofence ? 'text-slate-700' : 'text-slate-500'}`}>
            {geofenceDetail ? `Within delivery zone (${geofenceDetail})` : 'Within delivery geofence'}
          </Text>
        </View>
      </View>
    </View>
  );
}
