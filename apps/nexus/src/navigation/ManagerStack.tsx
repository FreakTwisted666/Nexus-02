/**
 * NEXUS - Manager Navigation Stack
 *
 * Navigation stack for users with 'manager' or 'admin' role.
 * Provides access to fleet management, dispatch, AI features, and analytics.
 *
 * @module navigation/ManagerStack
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DashboardScreen from '../screens/manager/DashboardScreen';
import LiveMapScreen from '../screens/manager/LiveMapScreen';
import ExceptionCenterScreen from '../screens/manager/ExceptionCenterScreen';
import AICommandScreen from '../screens/manager/AICommandScreen';
import ShipmentListScreen from '../screens/manager/ShipmentListScreen';
import ShipmentNewScreen from '../screens/manager/ShipmentNewScreen';
import SettingsScreen from '../screens/manager/SettingsScreen';
import AuditLogViewerScreen from '../screens/manager/AuditLogViewerScreen';
import ApiKeyManagementScreen from '../screens/manager/ApiKeyManagementScreen';

const Stack = createNativeStackNavigator();

/**
 * ManagerStack Component
 *
 * All screens accessible to managers and admins:
 * - Dashboard (root, no header)
 * - Live Map
 * - Exception Center
 * - AI Assistant
 * - Shipments (list and create)
 * - Settings
 * - Audit Logs
 */
export function ManagerStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen
        name="LiveMap"
        component={LiveMapScreen}
        options={{
          headerShown: true,
          title: 'Live Map',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
      <Stack.Screen
        name="ExceptionCenter"
        component={ExceptionCenterScreen}
        options={{
          headerShown: true,
          title: 'Exception Center',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
      <Stack.Screen
        name="AICommand"
        component={AICommandScreen}
        options={{
          headerShown: true,
          title: 'AI Assistant',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
      <Stack.Screen
        name="ShipmentList"
        component={ShipmentListScreen}
        options={{
          headerShown: true,
          title: 'Shipments',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
      <Stack.Screen
        name="ShipmentNew"
        component={ShipmentNewScreen}
        options={{
          headerShown: true,
          title: 'New Shipment',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          headerShown: true,
          title: 'Settings',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
      <Stack.Screen
        name="AuditLogViewer"
        component={AuditLogViewerScreen}
        options={{
          headerShown: true,
          title: 'Audit Logs',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
      <Stack.Screen
        name="ApiKeyManagement"
        component={ApiKeyManagementScreen}
        options={{
          headerShown: true,
          title: 'API Keys',
          headerStyle: { backgroundColor: '#0EA5E9' },
          headerTintColor: '#fff',
        }}
      />
    </Stack.Navigator>
  );
}
