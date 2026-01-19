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

// Mock Convex (will be replaced with actual Convex in production)
vi.mock('convex/react', () => ({
  useQuery: vi.fn(),
  useMutation: vi.fn(() => vi.fn()),
}));

// Mock Convex generated API (will be replaced with actual Convex in production)
vi.mock('../../../../convex/_generated/api', () => ({
  api: {
    shipments: {
      mutations: {
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        assignDriver: vi.fn(),
        updateStatus: vi.fn(),
        submitPOD: vi.fn(),
      },
      queries: {
        get: vi.fn(),
        getById: vi.fn(),
        listPending: vi.fn(),
        listByCompany: vi.fn(),
        listByStatus: vi.fn(),
        getByDriver: vi.fn(),
      },
    },
  },
}));

vi.mock('../../../../convex/_generated/dataModel', () => ({
  Id: {
    validate: vi.fn((id) => id),
  },
}));

// Mock Clerk
vi.mock('@clerk/clerk-expo', () => ({
  useAuth: vi.fn(() => ({
    getToken: vi.fn(),
    isLoaded: true,
    isSignedIn: true,
    userId: 'test-user-id',
  })),
}));
