# Detox E2E Testing - Complete Setup Guide

This guide provides step-by-step instructions for setting up and running Detox E2E tests for the NEXUS fleet management mobile apps.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Device Setup](#device-setup)
4. [Building Test Apps](#building-test-apps)
5. [Running Tests](#running-tests)
6. [Troubleshooting](#troubleshooting)
7. [CI/CD Integration](#cicd-integration)

## Prerequisites

### Required Software

| Software | Version | Purpose |
|----------|---------|---------|
| Node.js | 18.0.0+ | JavaScript runtime |
| npm | 9.0.0+ | Package manager |
| Xcode | 14.0+ | iOS development (macOS only) |
| Android Studio | Hedgehog (2023.1.1)+ | Android development |
| Java JDK | 11+ | Android build tooling |

### Check Versions

```bash
node --version   # Should be >=18.0.0
npm --version    # Should be >=9.0.0

# macOS only
xcodebuild -version

# Android
java -version
```

## Installation

### 1. Install Dependencies

```bash
# From project root
npm run install:all
```

This installs dependencies for:
- Root project (Detox)
- Manager app
- Driver app

### 2. Install Detox CLI (Optional)

```bash
npm install -g detox-cli
```

### 3. Verify Installation

```bash
# Check Detox is installed
npx detox --version

# Should output: 20.14.0 or similar
```

## Device Setup

### iOS Setup (macOS Only)

#### Install Xcode Command Line Tools

```bash
xcode-select --install
```

#### Install applesimutils (Required by Detox)

```bash
brew tap wix/brew
brew install applesimutils
```

#### Verify iOS Simulator

```bash
# List available simulators
xcrun simctl list devices

# Create iPhone 15 simulator if not exists
xcrun simctl create "iPhone 15" "iPhone 15" "iOS17.0"
```

#### Launch Simulator

```bash
# Launch iPhone 15 simulator
open -a Simulator

# Or from command line
xcrun simctl boot "iPhone 15"
```

### Android Setup

#### Install Android SDK

1. Install Android Studio
2. Open SDK Manager: Tools > SDK Manager
3. Install:
   - Android SDK Platform-Tools
   - Android SDK Build-Tools
   - Android 13.0 (API 33) or higher
   - Intel x86 Emulator Accelerator (HAXM installer)

#### Create Android Virtual Device (AVD)

```bash
# List existing AVDs
emulator -list-avds

# Create Pixel 5 API 33 AVD
avdmanager create avd \
  -n "Pixel_5_API_33" \
  -k "system-images;android-33;google_apis;x86_64" \
  --force

# Or use Android Studio: Tools > AVD Manager > Create Virtual Device
```

#### Launch Emulator

```bash
# Launch emulator
emulator -avd Pixel_5_API_33 &

# Or with specific options
emulator -avd Pixel_5_API_33 \
  -gpu host \
  -memory 2048 \
  -cores 2 &
```

#### Verify ADB Connection

```bash
# Check connected devices
adb devices

# Should show your emulator
# Example output:
# List of devices attached
# emulator-5554   device
```

## Building Test Apps

### iOS Build

```bash
# Build Manager app for iOS
npm run detox:build:ios

# Build Driver app for iOS
npm run detox:build:driver:ios
```

This will:
1. Compile the React Native app
2. Generate the .app bundle
3. Place it in the configured binary path

### Android Build

```bash
# Build Manager app for Android
npm run detox:build:android

# Build Driver app for Android
npm run detox:build:driver:android
```

This will:
1. Compile the React Native app
2. Generate the APK file
3. Place it in the configured binary path

### Build Troubleshooting

**Problem**: Build fails with "Cannot find module"
```bash
# Solution: Install app dependencies
cd apps/manager && npm install
cd ../driver && npm install
```

**Problem**: Android build fails
```bash
# Solution: Clean and rebuild
cd apps/manager/android
./gradlew clean
cd ../..
npm run detox:build:android
```

## Running Tests

### Run All Tests

```bash
# Manager app on iOS
npm run test:e2e:ios

# Manager app on Android
npm run test:e2e:android

# Driver app on iOS
npm run test:e2e:driver:ios

# Driver app on Android
npm run test:e2e:driver:android
```

### Run Specific Test File

```bash
# Run smoke tests only
detox test apps/manager/e2e/smoke.test.ts --configuration=manager.ios.sim.debug

# Run AI dispatch tests
detox test apps/manager/e2e/ai-dispatch.test.ts --configuration=manager.ios.sim.debug
```

### Run with Detox Developer Tools

```bash
# Start Detox in interactive mode
detox test --configuration=manager.ios.sim.debug --inspect

# Open Chrome DevTools for debugging
# chrome://inspect
```

### Watch Mode (Re-run on Changes)

```bash
# Not directly supported by Detox
# Use a file watcher to re-run tests
npx chokidar "apps/*/e2e/**/*.ts" -c "npm run test:e2e:ios"
```

## Troubleshooting

### Build Issues

#### "Binary not found at path"

**Cause**: App hasn't been built yet

**Solution**:
```bash
npm run detox:build:ios
# or
npm run detox:build:android
```

#### "Metro bundler not responding"

**Cause**: Metro bundler is not running or is stuck

**Solution**:
```bash
# Kill existing Metro processes
npx kill-port 8081

# Clear Metro cache
npx expo start -c

# Rebuild app
npm run detox:build:ios
```

### Test Execution Issues

#### "Timeout waiting for element"

**Cause**: Element doesn't exist or takes too long to appear

**Solution**:
1. Verify testID is correct in your React Native code
2. Increase timeout:
```typescript
await waitForElement(element, 15000);
```
3. Check app logs in simulator/emulator

#### "App crashes during test"

**Cause**: Runtime error in React Native app

**Solution**:
1. Check simulator/emulator logs:
```bash
# iOS: Open Xcode > Window > Devices and Simulators
# Android: adb logcat
```
2. Run app manually to reproduce crash
3. Fix React Native issue

### Device Issues

#### "iOS Simulator not found"

**Cause**: Simulator not installed or wrong device type

**Solution**:
```bash
# List available simulators
xcrun simctl list devices

# Update detox.config.js with correct device
# Or create the required simulator
xcrun simctl create "iPhone 15" "iPhone 15" "iOS17.0"
```

#### "Android Emulator not found"

**Cause**: Emulator not running or wrong AVD name

**Solution**:
```bash
# List available AVDs
emulator -list-avds

# Start emulator manually
emulator -avd Pixel_5_API_33

# Update detox.config.js with correct AVD name
```

#### "ADB device offline"

**Cause**: Emulator communication issue

**Solution**:
```bash
# Reset ADB
adb kill-server
adb start-server

# Restart emulator
emulator -avd Pixel_5_API_33
```

### Performance Issues

#### "Tests are too slow"

**Cause**: Many factors: device performance, network, test structure

**Solutions**:
1. Use faster simulator/emulator settings
2. Reduce number of tests in each suite
3. Use `beforeAll` instead of `beforeEach` where possible
4. Disable animations in test environment:
```typescript
// In e2e/init.js
beforeAll(async () => {
  await device.setLaunchArgs(['--disable-animation', '1']);
  await detox.init();
});
```

#### "Out of memory during build"

**Cause**: Build process exceeds available RAM

**Solution**:
```bash
# Increase Gradle memory (Android)
# Edit apps/manager/android/gradle.properties
org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=512m

# Increase Node memory
export NODE_OPTIONS="--max-old-space-size=4096"
```

## CI/CD Integration

### GitHub Actions

Create `.github/workflows/e2e.yml`:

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
      - name: Checkout
        uses: actions/checkout@v3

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

      - name: Build Manager App
        run: npm run detox:build:ios

      - name: Run Manager E2E Tests
        run: npm run test:e2e:ios

      - name: Upload Test Results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: ios-test-results
          path: e2e/artifacts/

  android:
    runs-on: macos-latest
    timeout-minutes: 30

    steps:
      - name: Checkout
        uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Setup Java
        uses: actions/setup-java@v3
        with:
          distribution: 'temurin'
          java-version: '11'

      - name: Install dependencies
        run: npm run install:all

      - name: Build Manager App
        run: npm run detox:build:android

      - name: Run Manager E2E Tests
        uses: reactivecircus/android-emulator-runner@v2
        with:
          api-level: 33
          target: google_apis
          arch: x86_64
          script: npm run test:e2e:android

      - name: Upload Test Results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: android-test-results
          path: e2e/artifacts/
```

### GitLab CI

Create `.gitlab-ci.yml`:

```yaml
stages:
  - e2e

e2e:ios:
  stage: e2e
  tags:
    - macos
  script:
    - npm run install:all
    - brew install wix/brew/applesimutils
    - npm run detox:build:ios
    - npm run test:e2e:ios
  artifacts:
    when: always
    paths:
      - e2e/artifacts/

e2e:android:
  stage: e2e
  tags:
    - android
  script:
    - npm run install:all
    - npm run detox:build:android
    - npm run test:e2e:android
  artifacts:
    when: always
    paths:
      - e2e/artifacts/
```

### Docker (Android Only)

Create `Dockerfile.e2e`:

```dockerfile
FROM reactnativecommunity/react-native-android:latest

# Install JDK
RUN yum install -y java-11-openjdk-devel

# Install Node.js
RUN curl -fsSL https://rpm.nodesource.com/setup_18.x | bash -
RUN yum install -y nodejs

# Setup Android SDK
ENV ANDROID_HOME=/opt/android-sdk
ENV PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/tools

WORKDIR /app
COPY package*.json ./
RUN npm install

CMD ["npm", "run", "test:e2e:android"]
```

## Best Practices

### 1. Test Organization

```
e2e/
├── smoke.test.ts          # Quick smoke tests
├── authentication.test.ts # Auth flows
├── dispatch.test.ts       # Core dispatch workflow
├── navigation.test.ts     # Navigation flows
└── regression.test.ts     # Bug regression tests
```

### 2. Test Data Management

```typescript
// Use test-specific companies/data
const TEST_COMPANY_ID = 'comp_test_e2e_001';

beforeAll(async () => {
  // Setup test data
  await createTestCompany(TEST_COMPANY_ID);
});

afterAll(async () => {
  // Cleanup test data
  await deleteTestCompany(TEST_COMPANY_ID);
});
```

### 3. Parallel Execution

```bash
# Run iOS and Android tests in parallel
npm run test:e2e:ios & npm run test:e2e:android
```

### 4. Video Recording (Detox Pro)

```javascript
// In detox.config.js
configurations: {
  'manager.ios.sim.debug': {
    device: 'simulator',
    app: 'manager.ios.debug',
    behavior: {
      recordLogs: 'all',
      recordVideos: 'failing',
      videoRecordingConfig: {
        android: {
          bitRate: 3000000
        },
        ios: {
          codec: 'h264'
        }
      }
    }
  }
}
```

### 5. Screenshot on Failure

```typescript
afterEach(async () => {
  if (testInfo.errors.length > 0) {
    await device.takeScreenshot('failure-screenshot');
  }
});
```

## Additional Resources

- [Detox Documentation](https://wix.github.io/Detox/)
- [Detox GitHub Issues](https://github.com/wix/Detox/issues)
- [React Native Testing](https://reactnative.dev/docs/testing-overview)
- [Expo E2E Testing](https://docs.expo.dev/eas/e2e/)
