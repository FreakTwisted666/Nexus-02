# NEXUS Navigation Testing - Quick Start Guide

## Prerequisites

Ensure you have Node.js installed and dependencies available:

```bash
# From project root
cd apps/manager
npm install

cd ../driver
npm install
```

## Running Tests

### 1. Regression Tests (Priority 0 - Run First)

Verify the navigation migration was successful:

```bash
# Manager App
cd apps/manager
npm run test:regression

# Driver App
cd apps/driver
npm run test:regression
```

### 2. Unit Tests

Test individual screen components:

```bash
# Manager App - All unit tests
cd apps/manager
npm run test:unit

# Manager App - Specific screen
npm run test -- src/screens/__tests__/DashboardScreen.test.tsx
npm run test -- src/screens/__tests__/ShipmentNewScreen.test.tsx

# Driver App - All unit tests
cd apps/driver
npm run test:unit

# Driver App - Specific screen
npm run test -- src/screens/__tests__/RouteScreen.test.tsx
```

### 3. All Tests

Run all tests for an app:

```bash
cd apps/manager
npm run test

cd apps/driver
npm run test
```

### 4. Watch Mode

Run tests in watch mode for development:

```bash
cd apps/manager
npm run test:watch
```

### 5. Coverage Report

Generate code coverage report:

```bash
cd apps/manager
npm run test:coverage

# View coverage report
open coverage/index.html  # macOS
start coverage/index.html # Windows
```

## Test Commands Reference

| Command | Purpose | Location |
|---------|---------|----------|
| `npm run test` | Run all tests in watch mode | apps/manager, apps/driver |
| `npm run test:ui` | Run tests with UI dashboard | apps/manager, apps/driver |
| `npm run test:coverage` | Generate coverage report | apps/manager, apps/driver |
| `npm run test:watch` | Run tests in watch mode | apps/manager, apps/driver |
| `npm run test:unit` | Run unit tests only | apps/manager, apps/driver |
| `npm run test:regression` | Run regression tests only | apps/manager, apps/driver |

## Expected Test Results

### Regression Tests

**Expected: All tests pass**

```
✔ Expo Router Removal
  ✔ should not have any expo-router imports in App.tsx
  ✔ should not have any expo-router imports in screens
  ✔ should not use router.push() or router.replace() in screens
  ✔ should not use useRouter hook

✔ React Navigation 7.x Implementation
  ✔ should import from @react-navigation/native in App.tsx
  ✔ should import from @react-navigation/native-stack in App.tsx
  ✔ should use createNativeStackNavigator
  ✔ should use NavigationContainer

✔ Screen Registration
  ✔ should have all 8 screens registered in App.tsx
  ✔ should have ShipmentNewScreen component
  ✔ should import all screen components in App.tsx

Test Files  1 passed (1)
     Tests  30 passed (30)
  Duration  2.5s
```

### Unit Tests

**Expected: Most tests pass**

```
DashboardScreen
  ✔ Rendering
    ✔ should render without crashing
    ✔ should display all KPI cards
    ✔ should display quick action buttons
  ✔ Navigation
    ✔ should navigate to LiveMap when View Map is pressed
    ✔ should navigate to ExceptionCenter when fraud alert card is pressed
  ✔ User Interactions
    ✔ should call auto-dispatch handler when Auto-Assign is pressed

ShipmentNewScreen
  ✔ Rendering
    ✔ should render without crashing
    ✔ should display all form sections
  ✔ Form Validation
    ✔ should validate customer name is required
    ✔ should validate phone number format
  ✔ Navigation
    ✔ should call goBack when back button is pressed
```

## Troubleshooting

### "Cannot find module" Errors

Install missing dependencies:

```bash
cd apps/manager
npm install --save-dev vitest vitest-react-native @testing-library/react-native @testing-library/jest-native c8
```

### "Navigation not found" Errors

Ensure components are wrapped with NavigationContainer via `renderWithNavigation`:

```typescript
import { renderWithNavigation } from '../../__tests__/utils/navigationMocks';

renderWithNavigation(<YourScreen navigation={mockNavigation} />);
```

### Tests Fail But App Works

Tests may need updates for React Native Testing Library. Check:
1. Test IDs are present in components
2. Mock data matches expected structure
3. Async operations use `waitFor`

## Coverage Targets

Current targets for NEXUS navigation:

| Component | Target | Current |
|-----------|--------|---------|
| Navigation components | 85% | - |
| Screen components | 80% | - |
| Navigation hooks | 90% | - |

## CI/CD Integration

Add to your CI pipeline:

```yaml
- name: Run Manager App Tests
  run: |
    cd apps/manager
    npm run test:regression
    npm run test:coverage

- name: Run Driver App Tests
  run: |
    cd apps/driver
    npm run test:regression
    npm run test:coverage
```

## Documentation

For comprehensive testing strategy, see:
- `docs/TEST_STRATEGY_NAVIGATION.md` - Full test strategy document
- `apps/manager/src/__tests__/README.md` - Implementation guide

## Support

For issues or questions:
1. Check test output for specific error messages
2. Review test templates in `src/__tests__/utils/`
3. Refer to React Native Testing Library docs
4. Check Vitest documentation at https://vitest.dev/

## Status

- Manager App: Regression tests ready, unit tests started
- Driver App: Regression tests ready, unit tests started
- E2E Tests: Not yet implemented (requires Detox setup)
