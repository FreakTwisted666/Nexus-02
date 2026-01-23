/**
 * NEXUS - Role-Based Navigation Router
 *
 * This component fetches the current user's role from Convex and
 * routes to the appropriate navigation stack (Manager or Driver).
 *
 * @module navigation/AppNavigator
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useUserRole } from '../hooks/useUserRole';
import { LoadingScreen } from '../screens/shared/LoadingScreen';
import { ManagerStack } from './ManagerStack';
import { DriverStack } from './DriverStack';

/**
 * AppNavigator Component
 *
 * Fetches the user's role and renders the appropriate navigation stack:
 * - admin/manager → ManagerStack (Dashboard, LiveMap, Shipments, etc.)
 * - driver → DriverStack (Route, Checklist, History, POD)
 *
 * Shows LoadingScreen while fetching user profile.
 */
export function AppNavigator() {
  const { userProfile, role, isLoading } = useUserRole();

  // Show loading screen while fetching user profile
  if (isLoading || !userProfile) {
    return <LoadingScreen />;
  }

  // Route to appropriate stack based on user role
  if (role === 'manager' || role === 'admin') {
    return (
      <NavigationContainer>
        <ManagerStack />
      </NavigationContainer>
    );
  }

  if (role === 'driver') {
    return (
      <NavigationContainer>
        <DriverStack />
      </NavigationContainer>
    );
  }

  // Fallback: Unknown role - show loading
  return <LoadingScreen />;
}
