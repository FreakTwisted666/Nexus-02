/**
 * NEXUS - Unified Fleet Management App
 *
 * Single application serving both Manager and Driver roles via RBAC.
 * Role-based navigation directs users to appropriate screens based on
 * their role in the users table.
 *
 * @module App
 */

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClerkProvider, useAuth, SignedIn, SignedOut } from '@clerk/clerk-expo';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { getConvexReactClient } from './src/services/convexClient';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthStack } from './src/navigation/AuthStack';
import { NativeWindStyleSheet } from 'nativewind';

// Configure NativeWind output for development
if (__DEV__) {
  NativeWindStyleSheet.setOutput({
    web: 'css',
    native: 'native',
  });
}

// Get the Convex client instance
const convex = getConvexReactClient();

// Get Clerk Publishable Key
const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

if (!CLERK_PUBLISHABLE_KEY) {
  console.warn('Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in environment');
}

/**
 * Main App Component
 *
 * Provides auth context and routes to appropriate navigation stack
 * based on authentication state.
 */
export default function App() {
  return (
    <SafeAreaProvider>
      <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY!}>
        <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
          <SignedIn>
            <AppNavigator />
          </SignedIn>
          <SignedOut>
            <AuthStack />
          </SignedOut>
        </ConvexProviderWithClerk>
      </ClerkProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
