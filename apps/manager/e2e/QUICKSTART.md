# E2E Testing Quick Start Guide

Get up and running with NEXUS Manager App E2E tests in 5 minutes.

## Prerequisites

- Node.js 18+ installed
- Android Studio or Xcode (macOS only)
- Android emulator or iOS simulator running
- npm or yarn package manager

## Installation (2 minutes)

```bash
# 1. Navigate to project root
cd C:\Users\Twisted\Desktop\Nexus-02

# 2. Install dependencies
npm install

# 3. Install Detox CLI globally
npm install -g detox-cli

# 4. Setup Detox configuration (if not already done)
npx detox init --configuration android.emu.debug
```

## Launch Emulator (1 minute)

**Android:**
```bash
# List available emulators
emulator -list-avds

# Launch emulator (replace with your AVD name)
emulator -avd pixel_5 -no-snapshot &
```

**iOS (macOS only):**
```bash
# List available simulators
xcrun simctl list devices

# Boot simulator
xcrun simctl boot "iPhone 15"
```

## Build App (1 minute)

```bash
# Build debug APK for Android
npx detox build --configuration android.emu.debug

# Or build for iOS (macOS only)
npx detox build --configuration ios.sim.debug
```

## Run Tests (1 minute)

```bash
# Run all E2E tests
npx detox test --configuration android.emu.debug

# Run specific test suite
npx detox test --configuration android.emu.debug apps/manager/e2e/smoke.test.ts

# Run with visible UI (for debugging)
npx detox test --configuration android.emu.debug --headless false
```

## Expected Output

```
PASS  apps/manager/e2e/smoke.test.ts
  Manager App Smoke Tests
    ✓ should launch the app successfully (234ms)
    ✓ should display the dashboard screen (456ms)
    ✓ should have a navigation bar (123ms)
    ✓ should have tab navigation for main screens (234ms)
    ✓ should navigate to Live Map screen when map tab is tapped (567ms)
    ✓ should navigate to Exception Center when exceptions tab is tapped (456ms)
    ✓ should display AI Command Center button (234ms)
    ✓ should display user profile or settings button (123ms)

Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
```

## Troubleshooting

### Issue: "App not installed"

**Solution:** Build the app first:
```bash
npx detox build --configuration android.emu.debug
```

### Issue: "Device not found"

**Solution:** Check if emulator is running:
```bash
adb devices
```

If no devices listed, launch emulator:
```bash
emulator -avd pixel_5 &
```

### Issue: Tests timeout

**Solution:** Increase timeout in test:
```typescript
await waitForElement(element, Timeouts.VERY_LONG);
```

### Issue: Element not found

**Solution:** Verify testID is added to component:
```tsx
<View testID={ManagerTestIds.DASHBOARD_SCREEN}>
```

Check `TEST_IDS_IMPLEMENTATION_GUIDE.md` for required test IDs.

## Running Individual Test Suites

### Smoke Tests (Basic UI)
```bash
npx detox test --configuration android.emu.debug apps/manager/e2e/smoke.test.ts
```

### Shipment Creation Tests
```bash
npx detox test --configuration android.emu.debug apps/manager/e2e/shipment-creation.test.ts
```

### Fraud Alert Handling Tests
```bash
npx detox test --configuration android.emu.debug apps/manager/e2e/fraud-alert-handling.test.ts
```

### Settings Management Tests
```bash
npx detox test --configuration android.emu.debug apps/manager/e2e/settings-management.test.ts
```

## Debugging Tips

### View Test Execution
```bash
# Run with verbose logging
npx detox test --loglevel verbose

# Run with visible UI
npx detox test --headless false

# Record tests (creates video recording)
npx detox test --record-logs all --record-performance all
```

### Interactive Debugging
```bash
# Attach Node.js debugger
npx detox test --inspect

# Then open Chrome DevTools and navigate to:
# chrome://inspect
```

### View Element Hierarchy
```bash
# Android: Dump UI hierarchy
adb shell uiautomator dump
adb pull /sdcard/window_dump.xml

# iOS: Use Accessibility Inspector in Xcode
```

## Common Commands

```bash
# Clean build cache
npx detox clean-framework-cache && npx detox build --configuration android.emu.debug

# Reinstall app
npx detox test --configuration android.emu.debug --reuse false

# Run tests in parallel (requires multiple emulators)
npx detox test --configuration android.emu.debug --workers 3

# Run specific test
npx detox test --configuration android.emu.debug --grep "should create a new shipment"

# List all Detox devices
detox devices
```

## Next Steps

1. ✅ Run smoke tests to verify setup
2. 📝 Read `README.md` for detailed test documentation
3. 🔧 Review `TEST_IDS_IMPLEMENTATION_GUIDE.md` to add test IDs to components
4. 🚀 Run all test suites to verify complete coverage
5. 📊 Check coverage report: `coverage/lcov-report/index.html`

## Support

- Documentation: `apps/manager/e2e/README.md`
- Test ID Guide: `apps/manager/e2e/TEST_IDS_IMPLEMENTATION_GUIDE.md`
- Detox Docs: https://wix.github.io/Detox/
- Issues: Check console output and `e2e/logs/` directory

## Success Criteria

You'll know everything is working when:

- ✅ All 8 smoke tests pass
- ✅ No "element not found" errors
- ✅ App launches and navigates correctly
- ✅ Tests complete within 2-3 minutes
- ✅ No app crashes during tests

Happy testing! 🎉
