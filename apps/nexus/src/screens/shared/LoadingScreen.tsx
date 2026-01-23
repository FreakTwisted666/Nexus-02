/**
 * NEXUS - Loading Screen Component
 *
 * Displays a loading indicator while the app fetches user profile
 * or determines which navigation stack to display.
 *
 * @module screens/shared/LoadingScreen
 */

import React from 'react';
import { View, ActivityIndicator, Text } from 'react-native';

export function LoadingScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-slate-50" testID="loading-screen">
      <ActivityIndicator size="large" color="#0EA5E9" testID="loading-spinner" />
      <Text className="mt-4 text-slate-600" testID="loading-text">Loading NEXUS...</Text>
    </View>
  );
}
