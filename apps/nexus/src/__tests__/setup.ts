/**
 * Test Setup File for Vitest with Node environment
 *
 * Global test configuration and mocks for Vitest tests.
 * React Native mocks are handled by setup.pre.ts (runs before this file).
 */

import { vi } from 'vitest';

// =============================================================================
// CLERK AUTH MOCKS
// =============================================================================
// These mocks can't be in alias files because they need vitest's vi

vi.mock('@clerk/clerk-expo', () => ({
  useAuth: () => ({
    userId: 'test-user-id',
    isLoaded: true,
    isSignedIn: true,
    getToken: () => Promise.resolve('test-token'),
    signOut: vi.fn(),
    reload: vi.fn(),
  }),
  ClerkProvider: ({ children }: any) => children,
  SignedIn: ({ children }: any) => children,
  SignedOut: ({ children }: any) => null,
  useUser: () => ({
    user: {
      id: 'test-user-id',
      firstName: 'Test',
      lastName: 'User',
      emailAddress: 'test@example.com',
      primaryEmailAddress: { emailAddress: 'test@example.com' },
    },
    isLoaded: true,
  }),
}));

// =============================================================================
// CONVEX CLERK INTEGRATION MOCKS
// =============================================================================

vi.mock('convex/react-clerk', () => ({
  ConvexProviderWithClerk: ({ children }: any) => children,
}));

// =============================================================================
// GLOBAL SETUP
// =============================================================================

// Reset all mocks before each test
beforeEach(() => {
  vi.clearAllMocks();
});

// Add missing globals for Node environment
global.console = {
  ...console,
  warn: vi.fn(),
  error: vi.fn(),
};
