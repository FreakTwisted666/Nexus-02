/**
 * Pre-setup file for Vitest tests in the Nexus app.
 * Must run before vitest loads any React Native modules.
 *
 * This file patches require.cache with stubs for React Native and related
 * packages BEFORE Vitest's esbuild transformer tries to process them.
 * This prevents the "Unexpected token 'typeof'" error that occurs when
 * esbuild encounters React Native's internal code.
 */

import { vi } from 'vitest';
import { setupReactNativeStubs } from '../../../../shared/vitest-react-native-setup';

// Setup React Native stubs
setupReactNativeStubs({
  // Mock react-navigation packages
  additionalStubs: {
    '@react-navigation/native': {
      __esModule: true,
      NavigationContainer: ({ children }: any) => children,
      useNavigation: () => ({ navigate: () => {}, goBack: () => {} }),
      useRoute: () => ({ params: {} }),
      useIsFocused: () => true,
    },
    '@react-navigation/native-stack': {
      __esModule: true,
      createNativeStackNavigator: () => ({
        Navigator: ({ children }: any) => children,
        Screen: () => null,
      }),
    },
    // Mock Convex packages to avoid esbuild typeof errors
    'convex': {
      __esModule: true,
      default: {},
    },
    'convex/react': {
      __esModule: true,
      useQuery: vi.fn(() => undefined),
      useMutation: vi.fn(() => vi.fn()),
      useAction: vi.fn(() => vi.fn()),
    },
  },
});
