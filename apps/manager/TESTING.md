# NEXUS Navigation Migration - Testing Guide

## Overview

This document provides comprehensive testing guidance for verifying the successful migration from expo-router to React Navigation 7.x in both the Manager and Driver apps.

## Test Files Created

### Manager App Tests

**File:** `apps/manager/__tests__/regression/navigation-migration.test.ts`

This comprehensive test suite validates:

1. **expo-router Removal**
   - No expo-router imports in App.tsx
   - No expo-router imports in any screen files
   - No usage of `router.push()`, `router.replace()`, `router.back()`
   - No usage of `useRouter` hook
   - No app/ directory structure (expo-router pattern)

2. **React Navigation 7.x Implementation**
   - Proper imports from @react-navigation/native
   - Proper imports from @react-navigation/native-stack
   - Usage of createNativeStackNavigator
   - Usage of NavigationContainer

3. **Screen Registration**
   - All 8 required screens registered in App.tsx:
     - Dashboard
     - LiveMap
     - ExceptionCenter
     - AICommand
     - ShipmentList
     - ShipmentNew
     - Settings
     - AuditLogViewer
   - All screen components imported correctly
   - No unregistered screen components

4. **Navigation Type Safety**
   - ManagerStackParamList type definition
   - All screens included in ManagerStackParamList
   - NativeStackNavigationProp imported
   - Typed useNavigation hook usage

5. **Navigation Methods**
   - Usage of navigation.navigate() instead of router.push()
   - Usage of navigation.goBack() instead of router.back()

6. **App Component Structure**
   - SafeAreaProvider wrapper
   - NavigationContainer present
   - Stack.Navigator configured
   - Proper screen options (headerShown, etc.)

7. **Dependencies**
   - @react-navigation/native present
   - @react-navigation/native-stack present
   - react-native-safe-area-context present
   - react-native-screens present
   - expo-router NOT present

8. **Build Verification**
   - Valid TypeScript syntax in App.tsx
   - Valid TypeScript syntax in all screen files

9. **Code Quality**
   - Default exports for all screens
   - No expo-router references in comments
   - Clean code without migration TODOs

### Driver App Tests

**File:** `apps/driver/__tests__/regression/navigation-migration.test.ts`

This comprehensive test suite validates:

1. **expo-router Removal**
   - Same validation as Manager app

2. **React Navigation 7.x Implementation**
   - Proper imports and setup
   - Stack.Navigator configuration

3. **Screen Registration**
   - All 4 required screens:
     - Route
     - PODCapture
     - Checklist
     - History
   - All screen files exist and are imported

4. **Navigation Type Safety**
   - DriverStackParamList or StackParamList defined
   - NativeStackNavigationProp imported

5. **Navigation Methods**
   - Proper navigation.navigate() usage
   - No router.* method calls

6. **App Component Structure**
   - SafeAreaProvider wrapper
   - NavigationContainer present
   - headerShown: false for Route screen

7. **Dependencies**
   - All React Navigation dependencies present
   - expo-location for GPS tracking
   - expo-network for VPN detection
   - @react-native-async-storage/async-storage for offline support
   - expo-battery for device monitoring
   - expo-router NOT present

8. **Offline-First Architecture**
   - AsyncStorage configured
   - Offline patterns in RouteScreen

## Configuration Files

### Vitest Config (Both Apps)

**Files:**
- `apps/manager/vitest.config.ts`
- `apps/driver/vitest.config.ts`

**Configuration:**
```typescript
import { defineConfig } from 'vitest/config';
import reactNative from 'vitest-react-native';
import path from 'path';

export default defineConfig({
  plugins: [reactNative()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/__tests__/setup.ts'],
    coverage: {
      provider: 'c8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        '__tests__/',
        '*.test.tsx',
        '*.test.ts',
        '**/types/**',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

**Features:**
- React Native environment via vitest-react-native
- jsdom environment for DOM simulation
- Coverage with c8 provider
- 80% coverage thresholds
- Path aliases (@/ for src/)

### Test Setup Files

**Files:**
- `apps/manager/src/__tests__/setup.ts`
- `apps/driver/src/__tests__/setup.ts`

**Manager App Setup:**
```typescript
import '@testing-library/jest-native/extend-expect';
import { vi } from 'vitest';

// Suppress console errors in tests
if (process.env.NODE_ENV !== 'test-debug') {
  global.console.error = vi.fn();
  global.console.warn = vi.fn();
}

// Mock React Native Animated
vi.mock('react-native/Libraries/Animated/NativeAnimatedHelper');

// Mock expo-status-bar
vi.mock('expo-status-bar', () => ({
  StatusBar: ({ style }: { style: string }) => null,
}));

// Mock Convex
vi.mock('convex/react', () => ({
  useQuery: vi.fn(),
  useMutation: vi.fn(() => vi.fn()),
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
```

**Driver App Setup (Additional Mocks):**
```typescript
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

// Mock AsyncStorage
vi.mock('@react-native-async-storage/async-storage', () => ({
  setItem: vi.fn(() => Promise.resolve()),
  getItem: vi.fn(() => Promise.resolve(null)),
  removeItem: vi.fn(() => Promise.resolve()),
  clear: vi.fn(() => Promise.resolve()),
}));
```

## Running Tests

### Install Dependencies (First Time)

```bash
# Manager App
cd apps/manager
npm install

# Driver App
cd apps/driver
npm install
```

### Run Regression Tests

```bash
# Manager App
cd apps/manager
npm run test:regression

# Driver App
cd apps/driver
npm run test:regression
```

### Run All Tests

```bash
# Manager App
cd apps/manager
npm test

# Driver App
cd apps/driver
npm test
```

### Run Tests with Coverage

```bash
# Manager App
cd apps/manager
npm run test:coverage

# Driver App
cd apps/driver
npm run test:coverage
```

### Run Tests in Watch Mode

```bash
# Manager App
cd apps/manager
npm run test:watch

# Driver App
cd apps/driver
npm run test:watch
```

### Run Tests with UI

```bash
# Manager App
cd apps/manager
npm run test:ui

# Driver App
cd apps/driver
npm run test:ui
```

## Test Coverage Expectations

Based on the vitest configuration, the following coverage thresholds are set:

- **Lines:** 80%
- **Functions:** 80%
- **Branches:** 75%
- **Statements:** 80%

## CI/CD Integration

These regression tests should be integrated into the CI/CD pipeline:

```yaml
# Example GitHub Actions workflow
- name: Run Manager App Regression Tests
  run: |
    cd apps/manager
    npm ci
    npm run test:regression

- name: Run Driver App Regression Tests
  run: |
    cd apps/driver
    npm ci
    npm run test:regression

- name: Upload Coverage Reports
  run: |
    # Upload to Codecov or similar service
```

## Pre-commit Hooks

Consider adding these tests to pre-commit hooks:

```json
// package.json
{
  "husky": {
    "hooks": {
      "pre-commit": "npm run test:regression"
    }
  }
}
```

## Troubleshooting

### Common Issues

1. **Module Not Found Errors**
   - Ensure all dependencies are installed: `npm install`
   - Check that vitest-react-native is installed

2. **TypeScript Errors**
   - Ensure TypeScript is compiled: `npx tsc --noEmit`
   - Check tsconfig.json configuration

3. **Mock Failures**
   - Verify setup.ts is properly configured
   - Check that all external dependencies are mocked

4. **Path Resolution Issues**
   - Verify path aliases in vitest.config.ts
   - Check that @/ resolves to src/

## Next Steps

1. Install dependencies in both apps
2. Run regression tests to verify migration
3. Fix any failing tests
4. Add additional unit tests for screen components
5. Integrate tests into CI/CD pipeline
6. Set up pre-commit hooks

## Success Criteria

The navigation migration is considered successful when:

- All regression tests pass
- No expo-router imports remain
- All screens are registered in App.tsx
- Navigation types are properly defined
- Apps build without TypeScript errors
- Test coverage meets thresholds (80%+)

## Files Created Summary

### Manager App
- `apps/manager/__tests__/regression/navigation-migration.test.ts`
- `apps/manager/vitest.config.ts`
- `apps/manager/src/__tests__/setup.ts`

### Driver App
- `apps/driver/__tests__/regression/navigation-migration.test.ts`
- `apps/driver/vitest.config.ts`
- `apps/driver/src/__tests__/setup.ts`

### Documentation
- `apps/manager/TESTING.md` (this file)

All test files are properly structured and ready to run once dependencies are installed.
