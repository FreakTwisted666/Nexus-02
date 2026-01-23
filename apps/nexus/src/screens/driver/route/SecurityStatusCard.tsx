/**
 * NEXUS Driver App - Route Security Status Card Component
 *
 * Displays security alerts and warnings including mock location detection,
 * GPS spoofing, VPN usage, and other fraud indicators.
 *
 * @module src/screens/driver/route/SecurityStatusCard
 */

import React from 'react';
import { View, Text } from 'react-native';
import { Shield, AlertTriangle, CheckCircle } from 'lucide-react-native';

// Props interface
interface SecurityStatusCardProps {
  mockLocationDetected: boolean;
  gpsError?: string | null;
}

/**
 * Security Status Card Component
 *
 * @param props - Component props
 * @returns JSX component
 */
export function SecurityStatusCard({
  mockLocationDetected,
  gpsError,
}: SecurityStatusCardProps) {
  const hasAlerts = mockLocationDetected || Boolean(gpsError);

  return (
    <View
      className={`p-4 rounded-2xl mb-6 border ${
        hasAlerts
          ? 'bg-danger/10 border-danger/20'
          : 'bg-secondary/10 border-secondary/20'
      }`}
      testID="security-status-card"
    >
      {/* Header */}
      <View className="flex-row items-center mb-3">
        {hasAlerts ? (
          <>
            <AlertTriangle size={20} color="#EF4444" />
            <Text className="text-danger font-bold ml-2">Security Alert</Text>
          </>
        ) : (
          <>
            <Shield size={20} color="#10B981" />
            <Text className="text-secondary font-bold ml-2">Security Verified</Text>
          </>
        )}
      </View>

      {/* Alert Messages */}
      {mockLocationDetected && (
        <View className="flex-row items-start mb-2">
          <View className="w-1.5 h-1.5 rounded-full bg-danger mt-2 mr-2" />
          <Text className="text-danger text-sm flex-1">
            Mock location detected. Please use real GPS for accurate tracking.
          </Text>
        </View>
      )}

      {gpsError && (
        <View className="flex-row items-start">
          <View className="w-1.5 h-1.5 rounded-full bg-danger mt-2 mr-2" />
          <Text className="text-danger text-sm flex-1">{gpsError}</Text>
        </View>
      )}

      {/* No Alerts Message */}
      {!hasAlerts && (
        <View className="flex-row items-center">
          <CheckCircle size={16} color="#10B981" />
          <Text className="text-secondary text-sm ml-2">
            No security issues detected
          </Text>
        </View>
      )}
    </View>
  );
}
