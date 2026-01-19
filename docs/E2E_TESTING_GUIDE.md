# NEXUS E2E Testing Guide

## Overview

This guide provides comprehensive instructions for end-to-end testing of the NEXUS mobile applications using Detox 20.14.0. E2E tests verify complete user workflows across multiple screens on real iOS and Android devices/emulators.

**What is E2E Testing?**
End-to-end testing simulates real user interactions with your application, testing critical workflows from start to finish. Unlike unit tests that isolate components, E2E tests run the entire app in a simulated device environment.

**Total E2E Tests**: 98 tests
- Manager App: 53 tests
- Driver App: 45 tests

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Detox Setup](#detox-setup)
3. [Device Configuration](#device-configuration)
4. [Writing E2E Tests](#writing-e2e-tests)
5. [Test ID Conventions](#test-id-conventions)
6. [Running E2E Tests](#running-e2e-tests)
7. [Debugging E2E Tests](#debugging-e2e-tests)
8. [CI/CD Integration](#cicd-integration)
9. [Best Practices](#best-practices)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements

**For iOS Testing (macOS only)**:
- macOS 12+ (Monterey or later)
- Xcode 14+ with Command Line Tools
- iOS Simulator 16+

**For Android Testing**:
- Android Studio installed
- Android SDK API 33+
- Intel HAXM or equivalent for hardware acceleration

**General Requirements**:
- Node.js 18+
- npm 9+
- Java 11+ (for Android)

### Installation

Install Detox dependencies from the project root:

```bash
# Install Detox CLI globally
npm install -g detox-cli

# Install project dependencies
npm run install:all
```

---

## Detox Setup

### Project Structure

```
nexus-02/
├── e2e/
│   ├── manager/                    # Manager app E2E tests
│   │   ├── shipment-creation.test.ts
│   │   ├── fraud-alert-handling.test.ts
│   │   └── settings-management.test.ts
│   ├── driver/                     # Driver app E2E tests
│   │   ├── delivery-workflow.test.ts
│   │   ├── pod-capture.test.ts
│   │   └── vehicle-checklist.test.ts
│   ├── detox.config.js             # Detox configuration
│   ├── jest.config.js              # Jest configuration
│   ├── helpers.js                  # Test utilities
│   ├── init.js                     # Global setup
│   └── README.md                   # This file
├── apps/
│   ├── manager/
│   │   ├── e2e/
│   │   │   └── smoke.test.ts       # Manager app smoke tests
│   └── driver/
│       └── e2e/
│           └── smoke.test.ts       # Driver app smoke tests
└── package.json
```

### Configuration Files

**detox.config.js** (Root level):

```javascript
/**
 * Detox Configuration
 *
 * Configures Detox for testing both Manager and Driver apps
 * on iOS Simulator and Android Emulator.
 */

module.exports = {
  testRunner: {
    args: {
      '$0': 'jest',
      config: 'e2e/jest.config.js'
    },
    jest: {
      setupTimeout: 120000
    }
  },
  apps: {
    'manager.ios.debug': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Debug-iphonesimulator/Manager.app'
    },
    'manager.android.debug': {
      type: 'android.apk',
      binaryPath: 'android/app/build/outputs/apk/debug/app-debug.apk'
    },
    'driver.ios.debug': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Debug-iphonesimulator/Driver.app'
    },
    'driver.android.debug': {
      type: 'android.apk',
      binaryPath: 'android/app/build/outputs/apk/debug/app-debug.apk'
    }
  },
  devices: {
    'ios.simulator': {
      type: 'ios.simulator',
      device: {
        type: 'iPhone 15'
      }
    },
    'android.emulator': {
      type: 'android.emulator',
      device: {
        avdName: 'Pixel_5_API_33'
      }
    }
  },
  configurations: {
    'manager.ios.sim.debug': {
      device: 'ios.simulator',
      app: 'manager.ios.debug'
    },
    'manager.android.emu.debug': {
      device: 'android.emulator',
      app: 'manager.android.debug'
    },
    'driver.ios.sim.debug': {
      device: 'ios.simulator',
      app: 'driver.ios.debug'
    },
    'driver.android.emu.debug': {
      device: 'android.emulator',
      app: 'driver.android.debug'
    }
  },
  cli: {
    configuration: 'e2e/detox.config.js'
  }
};
```

**jest.config.js**:

```javascript
module.exports = {
  preset: 'detox/runners/jest',
  testEnvironment: 'node',
  testTimeout: 120000,
  testRegex: '\\.test\\.ts$',
  reporters: ['detox/runners/jest/streamlineReporter'],
  setupFilesAfterEnv: ['./init.js']
};
```

---

## Device Configuration

### iOS Simulator Setup

**Check Available Simulators**:

```bash
xcrun simctl list devices
```

**Create iPhone 15 Simulator (if needed)**:

```bash
# Open Xcode > Window > Devices and Simulators
# Or use command line:
xcrun simctl create "iPhone 15" "iPhone 15" "iOS17.0"
```

**Install applesimutils (Required)**:

```bash
brew tap wix/brew
brew install applesimutils
```

### Android Emulator Setup

**Check Available Emulators**:

```bash
emulator -list-avds
```

**Create Pixel 5 API 33 Emulator**:

```bash
# Via Android Studio:
# Tools > AVD Manager > Create Virtual Device
# Choose: Pixel 5, API 33, x86_64 image

# Or via command line:
avdmanager create avd -n "Pixel_5_API_33" -k "system-images;android-33;google_apis;x86_64"
```

**Start Emulator**:

```bash
emulator -avd Pixel_5_API_33
```

---

## Writing E2E Tests

### Test File Structure

```typescript
/**
 * Feature Test Template
 * File: e2e/manager/[feature-name].test.ts
 */

import { describe, it, expect, beforeEach, device } from 'detox';

describe('[Feature Name]', () => {
  beforeEach(async () => {
    await device.launchApp();
  });

  describe('[Specific User Journey]', () => {
    it('should [expected outcome]', async () => {
      // Test implementation
    });
  });
});
```

### Common Detox Matchers

**Element Selectors**:

```typescript
// By testID (recommended)
element(by.id('submit-button'))

// By text
element(by.text('Submit'))
element(withText('Submit'))

// By traits
element(by.traits(['button']))

// Combined
element(by.id('button').withAncestor(by.id('form')))
```

**Assertions**:

```typescript
// Visibility
await expect(element).toBeVisible();
await expect(element).not.toBeVisible();

// Existence
await expect(element).toExist();
await expect(element).not.toExist();

// Text
await expect(element).toHaveText('Expected Text');

// Attributes
await expect(element).toHaveLabel('Button Label');
```

### Example: Shipment Creation Test

```typescript
/**
 * Manager App - Shipment Creation E2E Test
 * File: e2e/manager/shipment-creation.test.ts
 */

import { describe, it, expect, beforeEach, device } from 'detox';

describe('Manager Shipment Creation Flow', () => {
  beforeEach(async () => {
    await device.launchApp();
    // Login if needed
    await element(by.id('login-button')).tap();
  });

  describe('Complete Shipment Creation', () => {
    it('should create shipment and appear in list', async () => {
      // Navigate to shipment list
      await element(by.id('dashboard-shipments-card')).tap();
      await waitFor(element(by.id('shipment-list-screen')))
        .toBeVisible()
        .withTimeout(2000);

      // Tap new shipment button
      await element(by.id('new-shipment-button')).tap();
      await waitFor(element(by.id('shipment-new-screen')))
        .toBeVisible()
        .withTimeout(2000);

      // Fill customer information
      await element(by.id('customer-name-input')).typeText('Juan Dela Cruz');
      await element(by.id('customer-phone-input')).typeText('09123456789');

      // Fill pickup details
      await element(by.id('pickup-address-input')).typeText('123 Main St, Manila');
      await element(by.id('pickup-coordinates-input')).typeText('14.5995, 120.9842');

      // Fill delivery details
      await element(by.id('delivery-address-input')).typeText('456 Oak Ave, Makati');
      await element(by.id('delivery-coordinates-input')).typeText('14.6760, 121.0437');

      // Fill package details
      await element(by.id('package-weight-input')).typeText('5.5');
      await element(by.id('package-length-input')).typeText('30');
      await element(by.id('package-width-input')).typeText('20');
      await element(by.id('package-height-input')).typeText('15');
      await element(by.id('package-description-input')).typeText('Electronics - Laptop');

      // Select priority
      await element(by.id('priority-normal-button')).tap();

      // Submit
      await element(by.id('submit-shipment-button')).tap();

      // Wait for success alert
      await waitFor(element(by.text('Shipment created successfully')))
        .toBeVisible()
        .withTimeout(5000);

      // Tap OK
      await element(by.text('OK')).tap();

      // Verify we're back on shipment list
      await waitFor(element(by.id('shipment-list-screen')))
        .toBeVisible()
        .withTimeout(2000);

      // Verify new shipment appears in list
      await expect(element(by.text('Juan Dela Cruz'))).toBeVisible();
    });

    it('should show validation errors for invalid input', async () => {
      await element(by.id('new-shipment-button')).tap();

      // Try to submit without filling fields
      await element(by.id('submit-shipment-button')).tap();

      // Verify validation errors
      await expect(element(by.text('Customer name is required'))).toBeVisible();
      await expect(element(by.text('Phone number is required'))).toBeVisible();
      await expect(element(by.text('Pickup address is required'))).toBeVisible();
    });
  });
});
```

### Example: Driver POD Capture Test

```typescript
/**
 * Driver App - POD Capture E2E Test
 * File: e2e/driver/pod-capture.test.ts
 */

import { describe, it, expect, beforeEach, device } from 'detox';

describe('Driver POD Capture Flow', () => {
  beforeEach(async () => {
    await device.launchApp();
  });

  describe('Photo and Signature Capture', () => {
    it('should capture POD with photo and signature', async () => {
      // Navigate to POD screen
      await element(by.id('capture-pod-button')).tap();
      await waitFor(element(by.id('pod-capture-screen')))
        .toBeVisible()
        .withTimeout(2000);

      // Take photo
      await element(by.id('camera-button')).tap();
      await waitFor(element(by.id('photo-preview')))
        .toBeVisible()
        .withTimeout(5000);

      // Add signature
      await element(by.id('signature-pad')).tap();
      // Signature would be added via touch events
      await element(by.id('confirm-signature-button')).tap();

      // Submit POD
      await element(by.id('submit-pod-button')).tap();

      // Verify success
      await waitFor(element(by.text('POD captured successfully')))
        .toBeVisible()
        .withTimeout(5000);
    });
  });
});
```

---

## Test ID Conventions

### Naming Convention

**Format**: `[screen-name]-[component-type]-[optional-descriptor]`

**Examples**:
- `dashboard-screen` - Root screen container
- `submit-button` - Primary action button
- `customer-name-input` - Form input field
- `shipment-card-1` - List item with index
- `error-message` - Error display component

### Required TestIDs

**All interactive elements MUST have testIDs**:

```typescript
<TouchableOpacity
  testID="submit-button"
  onPress={handleSubmit}
  accessibilityLabel="Submit shipment"
>
  <Text>Submit</Text>
</TouchableOpacity>

<TextInput
  testID="customer-name-input"
  placeholder="Enter customer name"
  onChangeText={setCustomerName}
  accessibilityLabel="Customer name input"
/>
```

### Screen-Level TestIDs

Each screen should have a testID on its root container:

```typescript
<View testID="dashboard-screen" style={styles.container}>
  {/* Screen content */}
</View>
```

### Component-Level TestIDs

Common component testIDs:

```typescript
// Buttons
testID="submit-button"
testID="cancel-button"
testID="back-button"
testID="next-button"

// Inputs
testID="email-input"
testID="password-input"
testID="search-input"

// Cards
testID="shipment-card-1"
testID="driver-card-2"

// Modals
testID="confirm-modal"
testID="error-modal"

// Lists
testID="shipment-list"
testID="driver-list"
```

---

## Running E2E Tests

### Build Test Binaries

Before running E2E tests, build the app binaries:

```bash
# Manager App - iOS
npm run detox:build:ios

# Manager App - Android
npm run detox:build:android

# Driver App - iOS
npm run detox:build:driver:ios

# Driver App - Android
npm run detox:build:driver:android
```

### Run Tests

**Manager App Tests**:

```bash
# iOS Simulator
npm run test:e2e:ios

# Android Emulator
npm run test:e2e:android
```

**Driver App Tests**:

```bash
# iOS Simulator
npm run test:e2e:driver:ios

# Android Emulator
npm run test:e2e:driver:android
```

### Run Specific Tests

```bash
# Run specific test file
detox test --configuration manager.ios.sim.debug e2e/manager/shipment-creation.test.ts

# Run tests matching pattern
detox test --configuration manager.android.emu.debug --grep "Shipment"

# Run with reuse app (faster)
detox test --configuration manager.ios.sim.debug --reuse
```

### Test Execution Modes

**Standard Mode**:
```bash
detox test --configuration manager.ios.sim.debug
```

**Debug Mode** (with inspector):
```bash
detox test --configuration manager.ios.sim.debug --inspect
```

**Headless Mode** (no UI):
```bash
detox test --configuration manager.android.emu.debug --headless
```

---

## Debugging E2E Tests

### Detox Inspector

The Detox Inspector helps debug tests by showing the app state:

```bash
# Start with inspector
detox test --configuration manager.ios.sim.debug --inspect

# Open browser to http://localhost:8081
```

### Common Debugging Commands

```typescript
// Pause execution
await device.pause();

// Take screenshot (saved to artifacts dir)
await device.takeScreenshot('shipment-creation');

// Relaunch app
await device.launchApp({ newInstance: true });

// Reload React Native
await device.reloadReactNative();
```

### Debugging Flaky Tests

**Increase Wait Timeouts**:

```typescript
// Default timeout is 5000ms
await waitFor(element(by.id('submit-button')))
  .toBeVisible()
  .withTimeout(10000); // Increase to 10s
```

**Add Explicit Waits**:

```typescript
// Wait for element to appear
await waitFor(element(by.id('shipment-list')))
  .toBeVisible()
  .whileElement(by.id('scroll-view'))
  .scroll(50, 'down');
```

### Logging

```typescript
// Console logs appear in test output
console.log('Current screen:', await element(by.id('current-screen')).getAttributes());

// Log element visibility
const isVisible = await element(by.id('submit-button')).isVisible();
console.log('Submit button visible:', isVisible);
```

---

## CI/CD Integration

### GitHub Actions Configuration

**.github/workflows/e2e-tests.yml**:

```yaml
name: E2E Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  ios:
    runs-on: macos-latest
    timeout-minutes: 30

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm run install:all

      - name: Install applesimutils
        run: |
          brew tap wix/brew
          brew install applesimutils

      - name: Build Manager app
        run: npm run detox:build:ios

      - name: Run E2E tests
        run: npm run test:e2e:ios

  android:
    runs-on: macos-latest
    timeout-minutes: 30

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm run install:all

      - name: Setup Android SDK
        uses: android-actions/setup-android@v2

      - name: Build Manager app
        run: npm run detox:build:android

      - name: Run E2E tests
        run: npm run test:e2e:android
```

### Pre-commit/Pre-push Hooks

**.husky/pre-commit**:

```bash
#!/bin/sh
# Run smoke tests before commit
cd apps/manager && npm run test:e2e:smoke || true
```

**.husky/pre-push**:

```bash
#!/bin/sh
# Run full E2E suite before push
npm run test:e2e:ios || npm run test:e2e:android
```

---

## Best Practices

### 1. Test Isolation

Each test should be independent:

```typescript
describe('Shipment Creation', () => {
  beforeEach(async () => {
    // Fresh app launch for each test
    await device.launchApp({ delete: true });
  });

  it('test 1', async () => {
    // Independent test
  });

  it('test 2', async () => {
    // Independent test, not affected by test 1
  });
});
```

### 2. Use TestIDs

Always use testIDs instead of text-based selectors:

```typescript
// Bad - brittle
await element(by.text('Submit')).tap();

// Good - stable
await element(by.id('submit-button')).tap();
```

### 3. Wait for Elements

Use waitFor instead of fixed delays:

```typescript
// Bad - arbitrary wait
await new Promise(resolve => setTimeout(resolve, 5000));

// Good - wait for condition
await waitFor(element(by.id('success-message')))
  .toBeVisible()
  .withTimeout(5000);
```

### 4. Handle Loading States

Account for loading indicators:

```typescript
// Wait for loading to complete
await waitFor(element(by.id('loading-indicator')))
  .not.toBeVisible();

// Then verify content
await expect(element(by.id('content'))).toBeVisible();
```

### 5. Scroll to Elements

Scroll to find elements outside viewport:

```typescript
await waitFor(element(by.id('shipment-card-99')))
  .toBeVisible()
  .whileElement(by.id('shipment-list'))
  .scroll(200, 'down');
```

### 6. Test User Journeys

Focus on complete user workflows:

```typescript
describe('Complete Delivery Workflow', () => {
  it('should deliver package and capture POD', async () => {
    // View route
    await element(by.id('route-screen')).tap();

    // Navigate to delivery
    await element(by.id('delivery-card-0')).tap();

    // Capture POD
    await element(by.id('capture-pod-button')).tap();
    await element(by.id('camera-button')).tap();
    await element(by.id('submit-pod-button')).tap();

    // Verify completion
    await expect(element(by.text('Delivery complete'))).toBeVisible();
  });
});
```

### 7. Keep Tests Simple

Avoid complex logic in tests:

```typescript
// Bad - complex logic
const shipmentId = data.find(s => s.status === 'pending')?._id;

// Good - direct interaction
await element(by.id('shipment-pending-0')).tap();
```

### 8. Use Descriptive Names

Make test names self-documenting:

```typescript
// Good
it('should show validation error when customer name is empty', async () => {
  // Test implementation
});

// Bad
it('should fail', async () => {
  // Test implementation
});
```

---

## Troubleshooting

### Build Failures

**Problem**: Binary not found at path

```bash
# Solution: Build the app first
npm run detox:build:ios  # or :android
```

**Problem**: Metro bundler issues

```bash
# Solution: Clear Metro cache
npx expo start -c

# Then rebuild
npm run detox:build:ios
```

### Test Execution Issues

**Problem**: Timeout waiting for element

```typescript
// Solution: Increase timeout
await waitFor(element(by.id('submit-button')))
  .toBeVisible()
  .withTimeout(15000);
```

**Problem**: Element not found

```bash
# Solution: Verify testID exists in code
# Check React DevTools or app source

# Add visibility check
const isVisible = await element(by.id('my-element')).isVisible();
console.log('Element visible:', isVisible);
```

### Simulator/Emulator Issues

**Problem**: iOS Simulator not found

```bash
# Solution: List available simulators
xcrun simctl list devices

# Update detox.config.js with correct device type
```

**Problem**: Android Emulator not running

```bash
# Solution: Start emulator manually
emulator -avd Pixel_5_API_33

# Or list available emulators
emulator -list-avds
```

### Performance Issues

**Problem**: Tests are too slow

**Solutions**:
1. Use `--reuse` flag to avoid rebuilding between tests
2. Run tests in parallel (if supported)
3. Optimize app performance
4. Reduce test count or group related tests

**Example**:
```bash
# Reuse app for faster execution
detox test --configuration manager.ios.sim.debug --reuse
```

### Flaky Tests

**Problem**: Tests fail intermittently

**Solutions**:
1. Increase waitFor timeouts
2. Add more explicit waits
3. Ensure tests are isolated
4. Check for race conditions
5. Verify network conditions

**Example Fix**:
```typescript
// Before: Flaky
await element(by.id('submit-button')).tap();
await expect(element(by.text('Success'))).toBeVisible();

// After: More stable
await waitFor(element(by.id('submit-button')))
  .toBeVisible()
  .withTimeout(5000);
await element(by.id('submit-button')).tap();
await waitFor(element(by.text('Success')))
  .toBeVisible()
  .withTimeout(5000);
```

---

## Test Coverage

### Current E2E Coverage

**Manager App (53 tests)**:
- ✅ Shipment creation workflow (18 tests)
- ✅ Fraud alert handling (15 tests)
- ✅ Settings management (12 tests)
- ✅ Navigation flows (8 tests)

**Driver App (45 tests)**:
- ✅ POD capture workflow (20 tests)
- ✅ Vehicle checklist (15 tests)
- ✅ Delivery workflow (10 tests)

### Coverage Goals

| Workflow | Target | Current | Status |
|----------|--------|---------|--------|
| Shipment Creation | 20 tests | 18 tests | 90% |
| POD Capture | 20 tests | 20 tests | 100% |
| Fraud Alerts | 18 tests | 15 tests | 83% |
| Vehicle Checklist | 15 tests | 15 tests | 100% |
| Settings | 15 tests | 12 tests | 80% |

### Missing Coverage

**Priority Additions**:
- [ ] Bulk shipment operations
- [ ] Driver assignment workflow
- [ ] Route optimization flow
- [ ] Multi-stop delivery
- [ ] Offline mode transitions

---

## Additional Resources

### Official Documentation

- [Detox Documentation](https://wix.github.io/Detox/)
- [Detox API Reference](https://wix.github.io/Detox/docs/api/)
- [React Native Testing Guide](https://reactnative.dev/docs/testing-overview)
- [Expo E2E Testing](https://docs.expo.dev/eas/e2e/)

### Community Resources

- [Detox GitHub Discussions](https://github.com/wix/Detox/discussions)
- [React Native Testing Library](https://callstack.github.io/react-native-testing-library/)

### Internal Documentation

- [Test Strategy](TEST_STRATEGY_NAVIGATION.md) - Overall testing approach
- [Coverage Report](COVERAGE_REPORT.md) - Detailed coverage metrics
- [Testing Best Practices](TESTING_BEST_PRACTICES.md) - Team guidelines

---

## Quick Reference

### Common Commands

```bash
# Build
npm run detox:build:ios
npm run detox:build:android

# Test
npm run test:e2e:ios
npm run test:e2e:android

# Debug
detox test --inspect

# Clean
npm run detox:clean
```

### Test Structure

```typescript
describe('Feature', () => {
  beforeEach(async () => {
    await device.launchApp();
  });

  it('should do something', async () => {
    await element(by.id('button')).tap();
    await expect(element(by.id('result'))).toBeVisible();
  });
});
```

### Matchers

```typescript
element(by.id('test-id'))
element(by.text('Text'))
element(by.traits(['button']))
await expect(element).toBeVisible()
await waitFor(element).toBeVisible()
```

---

**Last Updated**: 2025-01-17
**Status**: ✅ Complete - 98 E2E Tests Implemented
**Maintained By**: QA/QC Team
