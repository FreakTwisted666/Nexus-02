import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { getConvexReactClient } from './src/services/convexClient';
import DashboardScreen from './src/screens/DashboardScreen';
import LiveMapScreen from './src/screens/LiveMapScreen';
import ExceptionCenterScreen from './src/screens/ExceptionCenterScreen';
import AICommandScreen from './src/screens/AICommandScreen';
import ShipmentListScreen from './src/screens/ShipmentListScreen';
import ShipmentNewScreen from './src/screens/ShipmentNewScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import AuditLogViewerScreen from './src/screens/AuditLogViewerScreen';

// Get the Convex client instance
const convex = getConvexReactClient();

// Get Clerk Publishable Key
const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

if (!CLERK_PUBLISHABLE_KEY) {
  console.warn('Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in environment');
}

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY!} tokenCache={undefined}>
        <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
          <NavigationContainer>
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
            </Stack.Navigator>
          </NavigationContainer>
        </ConvexProviderWithClerk>
      </ClerkProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
