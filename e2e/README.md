# Detox E2E Testing Setup

Complete Detox configuration for end-to-end testing of the NEXUS Manager and Driver mobile apps.

## Overview

This setup provides:
- **Detox 20.14.0** - Gray-box E2E testing framework for React Native
- **iOS Simulator** support for iPhone 15
- **Android Emulator** support for Pixel 5 API 33
- **Separate configurations** for both Manager and Driver apps
- **Test helpers** for common E2E operations
- **Smoke tests** to verify app launch and core navigation

## Prerequisites

### iOS (macOS only)
```bash
# Install Xcode Command Line Tools
xcode-select --install

# Install iOS Simulator
# Xcode should already include iOS simulators
```

### Android
```bash
# Install Android SDK via Android Studio
# Create an AVD (Android Virtual Device)
avdmanager create avd -n "Pixel_5_API_33" -k "system-images;android-33;google_apis;x86_64"

# Or use Android Studio > Tools > AVD Manager
```

### General
```bash
# Node.js 18+ required
node --version  # Should be >=18.0.0

# Install dependencies
npm run install:all
```

## Project Structure

```
nexus-02/
├── detox.config.js              # Detox configuration
├── e2e/
│   ├── jest.config.js          # Jest config for E2E tests
│   ├── init.js                 # Global setup/teardown
│   ├── helpers.js              # Reusable test utilities
│   └── README.md               # This file
├── apps/
│   ├── manager/
│   │   └── e2e/
│   │       └── smoke.test.ts   # Manager app smoke tests
│   └── driver/
│       └── e2e/
│           └── smoke.test.ts   # Driver app smoke tests
└── package.json                # Root package with E2E scripts
```

## Available Scripts

### Build Test Binaries
```bash
# Build Manager app for iOS simulator
npm run detox:build:ios

# Build Manager app for Android emulator
npm run detox:build:android

# Build Driver app for iOS simulator
npm run detox:build:driver:ios

# Build Driver app for Android emulator
npm run detox:build:driver:android
```

### Run E2E Tests
```bash
# Test Manager app on iOS simulator
npm run test:e2e:ios

# Test Manager app on Android emulator
npm run test:e2e:android

# Test Driver app on iOS simulator
npm run test:e2e:driver:ios

# Test Driver app on Android emulator
npm run test:e2e:driver:android
```

### Utilities
```bash
# Clean Detox build artifacts
npm run detox:clean
```

## Writing Tests

### Test File Structure

```typescript
import { describe, it, expect, beforeAll } from '@jest/globals';
import { reloadApp, waitForElement } from '../../e2e/helpers';

describe('Feature Name', () => {
  beforeAll(async () => {
    await reloadApp();
  });

  it('should do something', async () => {
    const element = element(by.id('test-id'));
    await waitForElement(element);
    await element.tap();
  });
});
```

### Available Test Helpers

#### `reloadApp()`
Reloads the React Native app, clearing all state and navigation.

```typescript
await reloadApp();
```

#### `waitForElement(element, timeout = 5000)`
Waits for an element to become visible.

```typescript
const submitButton = element(by.id('submit-button'));
await waitForElement(submitButton, 10000);
```

#### `tapAndWait(element, timeout = 3000)`
Taps an element and waits for it to disappear.

```typescript
const nextButton = element(by.id('next-button'));
await tapAndWait(nextButton);
```

#### `isElementVisible(element)`
Checks if an element exists and is visible (non-assertive).

```typescript
const modal = element(by.id('modal'));
if (await isElementVisible(modal)) {
  await modal.tap();
}
```

#### `scrollIntoView(scrollableElement, targetElement, maxScrolls = 5)`
Scrolls until an element becomes visible.

```typescript
const list = element(by.id('scrollable-list'));
const item = element(by.id('list-item-99'));
await scrollIntoView(list, item);
```

## Detox Matchers

### Element Matchers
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

### Assertions
```typescript
// Visibility
await expect(element).toBeVisible();
await expect(element).not.toBeVisible();

// Existence
await expect(element).toExist();
await expect(element).not.toExist();

// Text
await expect(element).toHaveText('Expected Text');

# Attributes
await expect(element).toHaveLabel('Button Label');
```

## Test ID Requirements

All interactive elements in your React Native components should have a `testID` prop:

```typescript
<TouchableOpacity
  testID="submit-button"
  onPress={handleSubmit}
>
  <Text>Submit</Text>
</TouchableOpacity>
```

## Configuration Details

### Detox Configurations

| Configuration | Device | App | Purpose |
|--------------|--------|-----|---------|
| `manager.ios.sim.debug` | iPhone 15 Simulator | Manager | Test Manager app on iOS |
| `manager.android.emu.debug` | Pixel 5 API 33 Emulator | Manager | Test Manager app on Android |
| `driver.ios.sim.debug` | iPhone 15 Simulator | Driver | Test Driver app on iOS |
| `driver.android.emu.debug` | Pixel 5 API 33 Emulator | Driver | Test Driver app on Android |

### Timeout Settings

- **Test Timeout**: 120 seconds (2 minutes)
- **Setup Timeout**: 120 seconds (2 minutes)
- **Element Wait**: Default 5 seconds (configurable)

## Troubleshooting

### Build Failures

**Problem**: `Binary not found at path`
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

**Problem**: `Timeout waiting for element`
```bash
# Solution: Increase timeout or check testID
await waitForElement(element, 15000); // Increase timeout
```

**Problem**: App launches but tests fail
```bash
# Solution: Check app logs in simulator/emulator
# iOS: Open Xcode > Window > Devices and Simulators
# Android: Run 'adb logcat' in terminal
```

### Simulator/Emulator Issues

**Problem**: Simulator not found
```bash
# Solution: List available simulators
xcrun simctl list devices

# Update detox.config.js with correct device type
```

**Problem**: Emulator not running
```bash
# Solution: List available emulators
emulator -list-avds

# Start emulator manually
emulator -avd Pixel_5_API_33
```

## Best Practices

1. **Use testIDs**: Always use `testID` props instead of text-based selectors
2. **Wait for elements**: Use `waitForElement()` instead of hard delays
3. **Reset state**: Use `reloadApp()` between test scenarios
4. **Keep tests focused**: Each test should verify one thing
5. **Page Object Model**: For complex apps, consider extracting page objects

## CI/CD Integration

### GitHub Actions Example

```yaml
name: E2E Tests

on: [push, pull_request]

jobs:
  ios:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm run install:all
      - run: brew tap wix/brew
      - run: brew install applesimutils
      - run: npm run detox:build:ios
      - run: npm run test:e2e:ios

  android:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm run install:all
      - run: npm run detox:build:android
      - run: npm run test:e2e:android
```

## Additional Resources

- [Detox Documentation](https://wix.github.io/Detox/)
- [Detox API Reference](https://wix.github.io/Detox/docs/api/)
- [React Native Testing Guide](https://reactnative.dev/docs/testing-overview)
- [Expo E2E Testing](https://docs.expo.dev/eas/e2e/)

## License

MIT
