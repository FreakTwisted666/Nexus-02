import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { getConvexReactClient } from './src/services/convexClient';
import RouteScreen from './src/screens/RouteScreen';
import ChecklistScreen from './src/screens/ChecklistScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import PODCaptureScreen from './src/screens/PODCaptureScreen';

const convex = getConvexReactClient();
const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY!} tokenCache={undefined}>
        <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
          <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Route" component={RouteScreen} />
              <Stack.Screen
                name="Checklist"
                component={ChecklistScreen}
                options={{
                  headerShown: true,
                  title: 'Pre-Trip Checklist',
                  headerStyle: { backgroundColor: '#10B981' },
                  headerTintColor: '#fff',
                }}
              />
              <Stack.Screen
                name="History"
                component={HistoryScreen}
                options={{
                  headerShown: true,
                  title: 'Delivery History',
                  headerStyle: { backgroundColor: '#10B981' },
                  headerTintColor: '#fff',
                }}
              />
              <Stack.Screen
                name="PODCapture"
                component={PODCaptureScreen}
                options={{
                  headerShown: true,
                  title: 'Proof of Delivery',
                  headerStyle: { backgroundColor: '#10B981' },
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
