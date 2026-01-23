/**
 * NEXUS - Driver Navigation Stack
 *
 * Navigation stack for users with 'driver' role.
 * Provides access to route navigation, delivery execution, and POD capture.
 *
 * @module navigation/DriverStack
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import RouteScreen from '../screens/driver/RouteScreen';
import ChecklistScreen from '../screens/driver/ChecklistScreen';
import HistoryScreen from '../screens/driver/HistoryScreen';
import PODCaptureScreen from '../screens/driver/PODCaptureScreen';

const Stack = createNativeStackNavigator();

/**
 * DriverStack Component
 *
 * All screens accessible to drivers:
 * - Route (root screen, main navigation)
 * - Pre-Trip Checklist
 * - Delivery History
 * - Proof of Delivery
 */
export function DriverStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Route" component={RouteScreen} />
      <Stack.Screen
        name="Checklist"
        component={ChecklistScreen}
        options={{
          headerShown: true,
          title: 'Pre-Trip Checklist',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
      <Stack.Screen
        name="History"
        component={HistoryScreen}
        options={{
          headerShown: true,
          title: 'Delivery History',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
      <Stack.Screen
        name="PODCapture"
        component={PODCaptureScreen}
        options={{
          headerShown: true,
          title: 'Proof of Delivery',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
    </Stack.Navigator>
  );
}
