import React from 'react';
import { Text, View } from 'react-native';
import { CheckCircle, ShieldAlert } from 'lucide-react-native';

type Props = {
  mockLocationDetected: boolean;
  gpsError: string | null;
};

export function SecurityStatusCard({ mockLocationDetected, gpsError }: Props) {
  return (
    <>
      <View
        className={`p-4 rounded-2xl flex-row items-center mb-6 border ${
          mockLocationDetected ? 'bg-danger/10 border-danger/20' : 'bg-secondary/10 border-secondary/20'
        }`}
      >
        {mockLocationDetected ? (
          <>
            <ShieldAlert size={20} color="#EF4444" />
            <Text className="text-danger font-medium ml-3 flex-1 text-sm">
              Mock Location Detected!
            </Text>
          </>
        ) : (
          <>
            <CheckCircle size={20} color="#10B981" />
            <Text className="text-secondary font-medium ml-3 flex-1 text-sm">
              GPS Secure. No VPN detected.
            </Text>
          </>
        )}
      </View>

      {gpsError && (
        <View className="bg-danger/10 p-4 rounded-2xl flex-row items-center mb-6 border border-danger/20">
          <ShieldAlert size={20} color="#EF4444" />
          <Text className="text-danger font-medium ml-3 flex-1 text-sm">{gpsError}</Text>
        </View>
      )}
    </>
  );
}

