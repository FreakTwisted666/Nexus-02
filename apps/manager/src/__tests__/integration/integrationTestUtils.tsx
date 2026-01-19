/**
 * Shared utilities for Manager App integration tests
 *
 * Provides common navigation stack setup and helper functions
 * to avoid code duplication across integration test files.
 */

import { ReactElement } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Import all screens for integration tests
import DashboardScreen from '../../screens/DashboardScreen';
import LiveMapScreen from '../../screens/LiveMapScreen';
import ExceptionCenterScreen from '../../screens/ExceptionCenterScreen';
import AICommandScreen from '../../screens/AICommandScreen';
import ShipmentListScreen from '../../screens/ShipmentListScreen';
import ShipmentNewScreen from '../../screens/ShipmentNewScreen';
import SettingsScreen from '../../screens/SettingsScreen';
import AuditLogViewerScreen from '../../screens/AuditLogViewerScreen';

// ============================================================================
// Types
// ============================================================================

export type ManagerStackParamList = {
  Dashboard: undefined;
  LiveMap: undefined;
  ExceptionCenter: undefined;
  AICommand: undefined;
  ShipmentList: undefined;
  ShipmentNew: undefined;
  Settings: undefined;
  AuditLogViewer: undefined;
};

// ============================================================================
// Screen Components Registry
// ============================================================================

export const SCREENS = {
  Dashboard: DashboardScreen,
  LiveMap: LiveMapScreen,
  ExceptionCenter: ExceptionCenterScreen,
  AICommand: AICommandScreen,
  ShipmentList: ShipmentListScreen,
  ShipmentNew: ShipmentNewScreen,
  Settings: SettingsScreen,
  AuditLogViewer: AuditLogViewerScreen,
} as const;

// ============================================================================
// Screen Options Configuration
// ============================================================================

export const SCREEN_OPTIONS = {
  LiveMap: {
    headerShown: true,
    title: 'Live Map',
    headerStyle: { backgroundColor: '#0EA5E9' },
    headerTintColor: '#fff',
  },
  ExceptionCenter: {
    headerShown: true,
    title: 'Exception Center',
    headerStyle: { backgroundColor: '#0EA5E9' },
    headerTintColor: '#fff',
  },
  AICommand: {
    headerShown: true,
    title: 'AI Assistant',
    headerStyle: { backgroundColor: '#0EA5E9' },
    headerTintColor: '#fff',
  },
  ShipmentList: {
    headerShown: true,
    title: 'Shipments',
    headerStyle: { backgroundColor: '#0EA5E9' },
    headerTintColor: '#fff',
  },
  ShipmentNew: {
    headerShown: true,
    title: 'New Shipment',
    headerStyle: { backgroundColor: '#0EA5E9' },
    headerTintColor: '#fff',
  },
  Settings: {
    headerShown: true,
    title: 'Settings',
    headerStyle: { backgroundColor: '#0EA5E9' },
    headerTintColor: '#fff',
  },
  AuditLogViewer: {
    headerShown: true,
    title: 'Audit Logs',
    headerStyle: { backgroundColor: '#0EA5E9' },
    headerTintColor: '#fff',
  },
} as const;

// ============================================================================
// Navigation Stack Setup
// ============================================================================

const Stack = createNativeStackNavigator<ManagerStackParamList>();

/**
 * Creates a test navigation app with all screens registered.
 * Use this for integration tests that need to test navigation flows.
 *
 * @param initialRouteName - The screen to start on (default: 'Dashboard')
 * @param screens - Optional array of screen names to include (defaults to all)
 * @returns NavigationContainer with configured stack navigator
 */
export function createTestApp(
  initialRouteName: keyof ManagerStackParamList = 'Dashboard',
  screens?: (keyof ManagerStackParamList)[]
): ReactElement {
  const screensToInclude = screens || (Object.keys(SCREENS) as (keyof ManagerStackParamList)[]);

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={initialRouteName}>
        {screensToInclude.map((screenName) => {
          const ScreenComponent = SCREENS[screenName];
          const screenOptions = SCREEN_OPTIONS[screenName];

          return (
            <Stack.Screen
              key={screenName}
              name={screenName}
              component={ScreenComponent}
              options={screenOptions}
            />
          );
        })}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

/**
 * Creates a minimal test navigation app with only specified screens.
 * Use this for focused integration tests.
 *
 * @param initialRouteName - The screen to start on
 * @param screens - Array of screen names to include
 * @returns NavigationContainer with configured stack navigator
 */
export function createMinimalTestApp(
  initialRouteName: keyof ManagerStackParamList,
  screens: (keyof ManagerStackParamList)[]
): ReactElement {
  return createTestApp(initialRouteName, screens);
}

// ============================================================================
// Helper Types
// ============================================================================

export type ScreenName = keyof ManagerStackParamList;

export const ALL_SCREEN_NAMES: ScreenName[] = [
  'Dashboard',
  'LiveMap',
  'ExceptionCenter',
  'AICommand',
  'ShipmentList',
  'ShipmentNew',
  'Settings',
  'AuditLogViewer',
];
