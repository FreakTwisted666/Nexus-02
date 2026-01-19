import '@testing-library/jest-native/extend-expect';
import { vi } from 'vitest';

// Suppress console errors in tests (unless debugging)
if (process.env.NODE_ENV !== 'test-debug') {
  global.console.error = vi.fn();
  global.console.warn = vi.fn();
}

// Mock expo-status-bar
vi.mock('expo-status-bar', () => ({
  StatusBar: ({ style }: { style: string }) => null,
}));

// Mock expo-location
vi.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: vi.fn(() =>
    Promise.resolve({ status: 'granted' })
  ),
  getCurrentPositionAsync: vi.fn(() =>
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
    })
  ),
  watchPositionAsync: vi.fn(() => Promise.resolve({ remove: vi.fn() })),
}));

// Mock expo-network
vi.mock('expo-network', () => ({
  getNetworkStateAsync: vi.fn(() =>
    Promise.resolve({
      isInternetReachable: true,
      type: 'wifi',
    })
  ),
}));

// Mock Convex
vi.mock('convex/react', () => ({
  useQuery: vi.fn(),
  useMutation: vi.fn(() => vi.fn()),
}));

// Mock AsyncStorage
vi.mock('@react-native-async-storage/async-storage', () => ({
  setItem: vi.fn(() => Promise.resolve()),
  getItem: vi.fn(() => Promise.resolve(null)),
  removeItem: vi.fn(() => Promise.resolve()),
  clear: vi.fn(() => Promise.resolve()),
}));

// Mock Clerk
vi.mock('@clerk/clerk-expo', () => ({
  useAuth: vi.fn(() => ({
    getToken: vi.fn(),
    isLoaded: true,
    isSignedIn: true,
    userId: 'test-driver-id',
  })),
}));
