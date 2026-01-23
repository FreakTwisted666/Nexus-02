/**
 * NEXUS Driver App - POD Validation Checklist Component
 *
 * Shows validation checklist for POD submission requirements.
 * Displays checkmarks for completed items and alerts for missing items.
 *
 * @module src/screens/driver/pod/PODValidationChecklist
 */

import React from 'react';
import { View, Text } from 'react-native';
import { CheckCircle, AlertCircle, MapPin, PenTool, Package, User } from 'lucide-react-native';

// Props interface
interface PODValidationChecklistProps {
  hasPhoto: boolean;
  hasSignature: boolean;
  receiverName: string;
  withinGeofence: boolean;
  geofenceDetail?: string;
}

/**
 * POD Validation Checklist Component
 *
 * @param props - Component props
 * @returns JSX component
 */
export function PODValidationChecklist({
  hasPhoto,
  hasSignature,
  receiverName,
  withinGeofence,
  geofenceDetail = '0m from target',
}: PODValidationChecklistProps) {
  /**
   * Render checklist item
   */
  const renderItem = (
    Icon: any,
    label: string,
    isValid: boolean,
    detail?: string
  ) => (
    <View className="flex-row items-center py-3 border-b border-slate-100 last:border-b-0">
      <View
        className={`p-2 rounded-full ${
          isValid ? 'bg-secondary/10' : 'bg-warning/10'
        }`}
      >
        {isValid ? (
          <CheckCircle size={18} color="#10B981" />
        ) : (
          <AlertCircle size={18} color="#F59E0B" />
        )}
      </View>
      <View className="ml-3 flex-1">
        <Text
          className={`font-medium text-sm ${isValid ? 'text-slate-700' : 'text-warning'}`}
        >
          {label}
        </Text>
        {detail && (
          <Text className="text-slate-500 text-xs">{detail}</Text>
        )}
      </View>
    </View>
  );

  return (
    <View
      className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 mb-6"
      testID="pod-validation-checklist"
    >
      {/* Header */}
      <Text className="text-slate-900 text-lg font-bold mb-4">
        Submission Checklist
      </Text>

      {/* Photo Check */}
      {renderItem(Package, 'Delivery Photo', hasPhoto)}

      {/* Signature Check */}
      {renderItem(PenTool, 'Recipient Signature', hasSignature)}

      {/* Receiver Name Check */}
      {renderItem(
        User,
        'Receiver Name',
        Boolean(receiverName.trim()),
        receiverName.trim() ? receiverName : 'Required'
      )}

      {/* Geofence Check */}
      {renderItem(
        MapPin,
        'Location Verification',
        withinGeofence,
        withinGeofence ? 'Within delivery zone' : geofenceDetail
      )}

      {/* Overall Status */}
      <View className="mt-4 pt-4 border-t border-slate-100">
        <View className="flex-row items-center justify-between">
          <Text className="text-slate-600 text-sm">Ready to submit</Text>
          <Text
            className={`text-sm font-bold ${
              hasPhoto && hasSignature && receiverName.trim() && withinGeofence
                ? 'text-secondary'
                : 'text-slate-400'
            }`}
          >
            {hasPhoto && hasSignature && receiverName.trim() && withinGeofence
              ? '✓ All requirements met'
              : `${[hasPhoto, hasSignature, Boolean(receiverName.trim()), withinGeofence].filter(Boolean).length}/4 complete`}
          </Text>
        </View>
      </View>
    </View>
  );
}
