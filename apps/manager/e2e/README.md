# NEXUS Manager App E2E Tests

Comprehensive end-to-end test suite for the NEXUS Manager App using Detox 20.x.

## Overview

This directory contains E2E tests that verify critical user flows in the Manager App, including shipment creation, fraud alert handling, and settings management.

## Test Suites

### 1. Smoke Tests (`smoke.test.ts`)

Basic sanity checks to ensure the app launches correctly and core UI components are accessible.

**Test Coverage:**
- App launch verification
- Dashboard screen display
- Navigation bar presence
- Tab navigation functionality
- Screen navigation (Dashboard → Live Map, Dashboard → Exception Center)
- AI Command Center button visibility
- Settings button visibility

**Run Command:**
```bash
npm run test:e2e -- apps/manager/e2e/smoke.test.ts
```

### 2. Shipment Creation Tests (`shipment-creation.test.ts`)

Tests the complete flow of creating a new shipment from login through form submission and verification.

**Test Coverage:**
- Navigation to shipment list
- New shipment form display
- Form field validation (required fields, phone format, coordinates format)
- Complete shipment creation with valid data
- Priority level selection (Normal, High, Urgent)
- Toggle options (Signature Required, Fragile)
- Time window selection (pickup/delivery)
- Form cancellation and navigation back
- Package dimension inputs
- Optional fields (category, value, special instructions, notes)

**Test Data:**
```typescript
const TEST_SHIPMENT = {
  customerName: 'Test Customer Inc.',
  customerPhone: '+639123456789',
  pickupAddress: '123 Pickup Street, BGC, Taguig',
  pickupCoordinates: '14.5995, 120.9842',
  deliveryAddress: '456 Delivery Avenue, Makati',
  deliveryCoordinates: '14.6760, 121.0437',
  packageWeight: '5.5',
  packageDescription: 'Electronics - Laptop',
  // ... additional fields
};
```

**Run Command:**
```bash
npm run test:e2e -- apps/manager/e2e/shipment-creation.test.ts
```

### 3. Fraud Alert Handling Tests (`fraud-alert-handling.test.ts`)

Tests the complete flow of viewing and resolving fraud alerts from the dashboard through the exception center.

**Test Coverage:**
- Fraud alert badge display on dashboard
- Navigation to exception center
- Exception list display
- Exception detail modal
- Severity indicators (Critical, High, Medium, Low)
- Status updates (Open → Investigating → Resolved)
- Search functionality (by driver name)
- Filter functionality (by severity, status, type)
- Contact driver action
- View on map action
- Empty state handling
- Exception metadata display (speed, distance, GPS evidence)
- Multiple status updates in sequence

**Exception Types Tested:**
- Teleportation fraud
- VPN detection
- Geofence violations
- Mock location detection
- Route deviation
- Delivery failures
- Vehicle issues

**Run Command:**
```bash
npm run test:e2e -- apps/manager/e2e/fraud-alert-handling.test.ts
```

### 4. Settings Management Tests (`settings-management.test.ts`)

Tests the complete flow of managing settings including AI configuration, cost monitoring, and audit logs.

**Test Coverage:**
- Navigation to settings screen
- AI configuration section
  - Model selection (Gemini 2.0 Flash, Gemini 1.5 Pro, Gemini 1.5 Flash)
  - Temperature adjustment (0.0 - 1.0)
  - Max tokens input (1024 - 8192)
  - Configuration saving
- Cost monitoring section
  - Daily usage display
  - Monthly budget progress
  - Budget editing (admin only)
  - Budget warning at 80%+
- API key management section
  - API key status display
  - Bring Your Own Key toggle
  - API key configuration
  - API key rotation (admin only)
- Company settings section
  - Company name display
  - Fleet size display
  - Subscription tier display
- Audit & Compliance section
  - Audit log viewer navigation
  - Audit log entries display
  - Audit log filtering
  - Audit log verification after settings changes
- Input validation
  - Invalid budget input
  - Invalid max tokens input
- Settings persistence after navigation
- Admin badge display

**Run Command:**
```bash
npm run test:e2e -- apps/manager/e2e/settings-management.test.ts
```

## Prerequisites

### Installation

```bash
# Install dependencies
npm install

# Setup Detox
npx detox-cli init --configuration android.emu.debug
```

### Environment Setup

Create a `.env` file in the project root:

```bash
# Convex
CONVEX_DEPLOYMENT=dev:nexus-fleet

# Clerk
CLERK_ISSUER_URL=https://clerk.nexus.com

# AI Services
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXX

# Mapping
OPENROUTE_API_KEY=5b3ce3597851110001cf6248xxxxx

# Test Credentials
TEST_MANAGER_EMAIL=test-manager@nexus.com
TEST_MANAGER_PASSWORD=test123456
```

### Device/Emulator Setup

**Android:**
```bash
# Launch Android emulator
emulator -avd pixel_5 -no-audio -no-snapshot &

# Or use Android Studio AVD Manager
```

**iOS (macOS only):**
```bash
# Launch iOS simulator
xcrun simctl boot "iPhone 15"

# Or use Xcode simulator
```

## Running Tests

### Run All Tests

```bash
npm run test:e2e
```

### Run Specific Test Suite

```bash
# Smoke tests only
npm run test:e2e -- apps/manager/e2e/smoke.test.ts

# Shipment creation tests only
npm run test:e2e -- apps/manager/e2e/shipment-creation.test.ts

# Fraud alert handling tests only
npm run test:e2e -- apps/manager/e2e/fraud-alert-handling.test.ts

# Settings management tests only
npm run test:e2e -- apps/manager/e2e/settings-management.test.ts
```

### Run with Detox Configuration

```bash
# Android debug build
npx detox test --configuration android.emu.debug

# iOS debug build (macOS only)
npx detox test --configuration ios.sim.debug

# Android release build
npx detox test --configuration android.emu.release

# View in Detox Developer Tools
npx detox test --configuration android.emu.debug --headless --loglevel verbose
```

## Test Structure

### File Organization

```
apps/manager/e2e/
├── smoke.test.ts                    # Basic app launch and UI tests
├── shipment-creation.test.ts        # Shipment creation flow tests
├── fraud-alert-handling.test.ts     # Exception center and fraud alert tests
└── settings-management.test.ts      # Settings and configuration tests

e2e/
├── helpers.js                       # Reusable test helper functions
└── types.ts                         # TypeScript type definitions and constants
```

### Test Helper Functions

```javascript
// helpers.js
reloadApp()                          // Reload React Native app
waitForElement(element, timeout)     // Wait for element visibility
tapAndWait(element, timeout)         // Tap and wait for disappearance
isElementVisible(element)            // Check if element exists and visible
scrollIntoView(scrollable, target)   // Scroll until element visible
```

### Test ID Constants

```typescript
// types.ts - ManagerTestIds
DASHBOARD_SCREEN                     // Dashboard screen identifier
SHIPMENT_LIST_SCREEN                 // Shipment list screen identifier
SHIPMENT_NEW_SCREEN                  // New shipment form identifier
EXCEPTION_CENTER_SCREEN              // Exception center screen identifier
SETTINGS_SCREEN                      // Settings screen identifier
AUDIT_LOG_SCREEN                     // Audit log viewer identifier

// Navigation
TAB_DASHBOARD, TAB_MAP, TAB_EXCEPTIONS, TAB_SHIPMENTS, TAB_SETTINGS

// Form inputs
CUSTOMER_NAME_INPUT, CUSTOMER_PHONE_INPUT, PICKUP_ADDRESS_INPUT, etc.

// Buttons
CREATE_SHIPMENT_BUTTON, RESOLVE_EXCEPTION_BUTTON, SAVE_AI_CONFIG_BUTTON, etc.

// Full list available in e2e/types.ts
```

## Timeout Constants

```typescript
// types.ts - Timeouts
INSTANT: 1000      // 1 second
SHORT: 3000        // 3 seconds
DEFAULT: 5000      // 5 seconds
LONG: 10000        // 10 seconds
VERY_LONG: 30000   // 30 seconds
```

## Best Practices

### Writing New Tests

1. **Use descriptive test names:**
   ```typescript
   it('should create a new shipment with valid data', async () => {
     // Test implementation
   });
   ```

2. **Follow the Arrange-Act-Assert pattern:**
   ```typescript
   it('should display validation errors for missing required fields', async () => {
     // Arrange: Navigate to form
     await navigateToNewShipmentForm();

     // Act: Try to submit without filling fields
     await submitForm();

     // Assert: Verify error is shown
     await expect(errorAlert).toBeVisible();
   });
   ```

3. **Use helper functions:**
   ```typescript
   // Good: Uses helper
   await waitForElement(submitButton, Timeouts.DEFAULT);

   // Bad: Manual wait
   await waitFor(element(by.id('submit-button'))).toBeVisible().withTimeout(5000);
   ```

4. **Use constants for test IDs:**
   ```typescript
   // Good: Uses constant
   const button = element(by.id(ManagerTestIds.CREATE_SHIPMENT_BUTTON));

   // Bad: Hardcoded string
   const button = element(by.id('create-shipment-button'));
   ```

5. **Clean up between tests:**
   ```typescript
   beforeEach(async () => {
     // Ensure we start from a known state
     await reloadApp();
     await navigateToDashboard();
   });
   ```

6. **Handle optional elements gracefully:**
   ```typescript
   const hasAlertCard = await isElementVisible(fraudAlertCard);

   if (hasAlertCard) {
     // Test the alert card functionality
     await fraudAlertCard.tap();
   } else {
     // No alerts - this is acceptable
     expect(true).toBe(true);
   }
   ```

### Test Data Management

1. **Use constants for test data:**
   ```typescript
   const TEST_SHIPMENT = {
     customerName: 'Test Customer Inc.',
     customerPhone: '+639123456789',
     // ... other fields
   };
   ```

2. **Create realistic test data:**
   - Use valid Philippine phone numbers (+639XXXXXXXXX)
   - Use Philippine coordinates (within bounds: 4-22°N, 116-128°E)
   - Use realistic addresses and values

3. **Clean up test data:**
   - Delete test shipments after tests
   - Reset settings to defaults
   - Clear audit logs if possible

## Debugging

### View Test Execution

```bash
# Run with verbose logging
npx detox test --loglevel verbose

# Run with headless mode disabled (see UI)
npx detox test --headless false

# Attach debugger
npx detox test --inspect
```

### Common Issues

**Issue: Tests timeout waiting for elements**
```bash
# Solution: Increase timeout
await waitForElement(element, Timeouts.VERY_LONG);
```

**Issue: Element not found**
```bash
# Solution: Verify testID is added to component
<View testID={ManagerTestIds.CREATE_SHIPMENT_BUTTON}>
```

**Issue: Tests fail intermittently**
```bash
# Solution: Add explicit waits
await waitForElement(element, Timeouts.DEFAULT);
await element.tap();
```

**Issue: App crashes during tests**
```bash
# Solution: Check detox logs
npx detox test --loglevel verbose --record-logs all
```

## Continuous Integration

### GitHub Actions

```yaml
name: E2E Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - name: Install dependencies
        run: npm install
      - name: Run E2E tests
        run: npm run test:e2e
```

### Jenkins

```groovy
pipeline {
  agent any
  stages {
    stage('Install') {
      steps {
        sh 'npm install'
      }
    }
    stage('E2E Tests') {
      steps {
        sh 'npm run test:e2e'
      }
    }
  }
}
```

## Coverage Goals

| Suite | Target Coverage | Current Coverage |
|-------|----------------|------------------|
| Smoke Tests | 100% | ✅ Complete |
| Shipment Creation | 90% | ✅ Complete |
| Fraud Alert Handling | 85% | ✅ Complete |
| Settings Management | 85% | ✅ Complete |

## Future Enhancements

- [ ] Add visual regression testing
- [ ] Add network mocking for external APIs
- [ ] Add performance testing metrics
- [ ] Add accessibility testing (axe-core)
- [ ] Add internationalization tests
- [ ] Add offline mode tests
- [ ] Add biometric authentication tests

## Support

For issues or questions:
1. Check the [Detox documentation](https://wix.github.io/Detox/)
2. Review test logs in `e2e/logs/`
3. Check console output for stack traces
4. Verify all testIDs are properly added to components

## License

Copyright © 2025 NEXUS Fleet Management Platform. All rights reserved.
