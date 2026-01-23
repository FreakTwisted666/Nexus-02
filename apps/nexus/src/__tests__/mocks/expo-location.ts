/**
 * Mock for expo-location (no vitest imports to avoid typeof errors)
 */
import React from 'react';

export const LocationPermissionStatus = {
  GRANTED: 'granted',
  DENIED: 'denied',
  UNDETERMINED: 'undetermined',
};

export const Accuracy = {
  Low: 0,
  Balanced: 1,
  High: 2,
  Best: 3,
};

export const ActivityType = {
  Other: 0,
  AutomotiveNavigation: 1,
  Fitness: 2,
  OtherNavigation: 3,
};

export const GeofencingEventType = {
  Enter: 1,
  Exit: 2,
};

export const requestForegroundPermissionsAsync = () =>
  Promise.resolve({ status: 'granted' });

export const requestBackgroundPermissionsAsync = () =>
  Promise.resolve({ status: 'granted' });

export const getForegroundPermissionsAsync = () =>
  Promise.resolve({ status: 'granted' });

export const getBackgroundPermissionsAsync = () =>
  Promise.resolve({ status: 'granted' });

export const getCurrentPositionAsync = () =>
  Promise.resolve({
    coords: {
      latitude: 14.5995,
      longitude: 120.9842,
      altitude: null,
      accuracy: 10,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: Date.now(),
    mocked: false,
  });

export const watchPositionAsync = () =>
  Promise.resolve({
    remove: () => {},
  });

export const hasStartedLocationUpdatesAsync = () => Promise.resolve(false);

export const startLocationUpdatesAsync = () => Promise.resolve();

export const stopLocationUpdatesAsync = () => Promise.resolve();

export const getLastKnownPositionAsync = () => Promise.resolve(null);

export const getAvailabilityStatusAsync = () => Promise.resolve('available');

export const isBackgroundLocationAvailableAsync = () => Promise.resolve(true);

export const geocodeAsync = () => Promise.resolve([]);

export const reverseGeocodeAsync = () => Promise.resolve([]);

export const enableNetworkProviderAsync = () => Promise.resolve();

export const disableNetworkProviderAsync = () => Promise.resolve();
