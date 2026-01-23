# NEXUS App Testing Guide

## TDD Workflow for Pending Tasks

This guide documents the Test-Driven Development approach for completing the NEXUS app merge tasks.

---

## Task Status

### Task 1: E2E Smoke Test (HIGH) - mknx1jk1545
- **Status**: TESTS WRITTEN (RED phase complete)
- **File**: `e2e/smoke-test.e2e.ts`
- **Test Cases**: 35+ test cases covering:
  - App initialization
  - Auth flow (sign in, sign up, error handling)
  - Role-based navigation (Manager vs Driver)
  - All screens accessibility
  - Performance benchmarks

### Task 2: Screen Import Verification (NORMAL) - mknx1jm2b58
- **Status**: TESTS WRITTEN (RED phase complete)
- **Files**:
  - `src/__tests__/unit/ScreenImportVerification.test.ts`
  - `src/__tests__/integration/NavigationIntegration.test.tsx`
- **Test Cases**: 40+ test cases covering:
  - All 17 screens can be imported
  - No broken dependencies
  - Role-based navigation works correctly
  - Auth state transitions
  - Error handling

### Task 3: Component Consolidation (LOW) - mknx1jhqc84
- **Status**: PENDING (need to write tests first)
- **Goal**: Consolidate ShipmentCard and RouteOverlay to shared/

---

## Running Tests

### Unit Tests

```bash
cd apps/nexus

# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Watch mode
npm run test:watch

# Run specific test file
npx vitest run src/__tests__/unit/ScreenImportVerification.test.ts

# Run integration tests
npx vitest run src/__tests__/integration/
```

### E2E Tests

```bash
cd apps/nexus

# Build the app for testing
# Android
npm run android
# iOS (macOS only)
npm run ios

# Run E2E tests
npx detox test --configuration android.emu.debug
npx detox test --configuration ios.sim.debug

# Run specific E2E test
npx detox test e2e/smoke-test.e2e.ts

# Build and test in one command
npx detox build --configuration android.emu.debug && npx detox test --configuration android.emu.debug
```

---

## Test Structure

```
apps/nexus/
├── e2e/
│   ├── smoke-test.e2e.ts          # E2E smoke tests
│   ├── init.ts                     # E2E helpers
│   └── jest.config.js              # Jest config for Detox
├── src/
│   ├── __tests__/
│   │   ├── setup.ts                # Global test setup and mocks
│   │   ├── unit/
│   │   │   └── ScreenImportVerification.test.ts
│   │   ├── integration/
│   │   │   └── NavigationIntegration.test.tsx
│   │   └── utils/
│   │       └── navigationMocks.tsx # Navigation mock utilities
│   ├── screens/
│   │   ├── auth/
│   │   ├── driver/
│   │   │   └── __tests__ChecklistScreen.test.tsx
│   │   │   └── __tests__HistoryScreen.test.tsx
│   │   ├── manager/
│   │   └── shared/
│   └── navigation/
└── vitest.config.ts
```

---

## Test Coverage Targets

As per project standards, the minimum coverage is **80%**:

| Metric | Target | Current (Estimated) |
|--------|--------|---------------------|
| Statements | 80% | ~20% |
| Branches | 75% | ~10% |
| Functions | 80% | ~25% |
| Lines | 80% | ~20% |

**Note**: Current coverage is low because we only have 2 screen tests. The new tests will significantly improve this.

---

## TDD Process

### 1. RED Phase - Write Tests First (COMPLETE for Tasks 1 & 2)

All test expectations have been written BEFORE implementation:

- **E2E Smoke Tests**: Defines what "app starts successfully" means
- **Import Verification**: Tests that detect broken imports
- **Navigation Integration**: Tests role-based routing

### 2. GREEN Phase - Run Tests (EXPECT FAILURES)

```bash
cd apps/nexus
npm test
```

**Expected Result**: Tests should FAIL because:
- Some screen imports might be broken
- Some screens might not have test IDs for Detox
- Navigation might have issues

### 3. IMPROVE Phase - Fix Implementation

Once we identify failures from running tests:

1. Fix broken imports
2. Add missing test IDs to screens
3. Fix navigation issues
4. Re-run tests until they pass

### 4. REFACTOR Phase - Improve Code

After tests pass:
1. Remove code duplication
2. Improve naming
3. Optimize performance
4. Re-run tests to ensure no regressions

### 5. VERIFY Phase - Coverage Check

```bash
npm run test:coverage
```

Ensure 80%+ coverage across all code.

---

## Test Data

### Convex Mock Data

Create test users in Convex for E2E testing:

```typescript
// Test users needed for E2E
{
  clerkUserId: 'test_manager_001',
  email: 'manager@example.com',
  role: 'manager',
  companyId: 'test_company_001'
}

{
  clerkUserId: 'test_driver_001',
  email: 'driver@example.com',
  role: 'driver',
  companyId: 'test_company_001'
}

{
  clerkUserId: 'test_admin_001',
  email: 'admin@example.com',
  role: 'admin',
  companyId: 'test_company_001'
}
```

### Test IDs for Detox

Screens must include `testID` props for E2E testing:

```tsx
// Example: Adding test IDs to screens
<Button
  testID="sign-in-button"
  title="Sign In"
  onPress={handleSignIn}
/>

<TextInput
  testID="email-input"
  placeholder="Email"
/>

<TextInput
  testID="password-input"
  placeholder="Password"
  secureTextEntry
/>
```

---

## Next Steps

### Immediate (HIGH Priority)

1. **Run Unit Tests**:
   ```bash
   cd apps/nexus
   npm test
   ```

2. **Fix Any Import Errors**:
   - The ScreenImportVerification tests will detect broken imports
   - Fix any screens that fail to import

3. **Add Test IDs to Screens**:
   - Go through each screen
   - Add `testID` props to interactive elements
   - Use descriptive test IDs (e.g., "sign-in-button", "email-input")

### Short Term (NORMAL Priority)

4. **Run E2E Tests**:
   ```bash
   npx detox build --configuration android.emu.debug
   npx detox test --configuration android.emu.debug
   ```

5. **Fix E2E Failures**:
   - Add missing test IDs
   - Fix navigation issues
   - Ensure all screens are accessible

### Long Term (LOW Priority)

6. **Component Consolidation Tests**:
   - Write tests for ShipmentCard
   - Write tests for RouteOverlay
   - Then consolidate to shared/

7. **Increase Coverage**:
   - Write tests for remaining screens
   - Target 80%+ coverage

---

## Test Quality Checklist

Before marking tests complete:

- [ ] All tests written BEFORE implementation (TDD)
- [ ] All tests currently failing (RED phase)
- [ ] Test IDs added to all interactive elements
- [ ] Mocks properly configured for external dependencies
- [ ] Tests are independent (no shared state)
- [ ] Test names describe what's being tested
- [ ] Assertions are specific and meaningful
- [ ] Coverage report shows ≥80% after GREEN phase

---

## Troubleshooting

### Tests Not Running

```bash
# Check Vitest installation
npm list vitest

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Clear Vitest cache
npx vitest --clear-cache
```

### E2E Tests Failing

```bash
# Check Detox installation
npm list detox

# Rebuild app
npx detox build --configuration android.emu.debug

# Check emulator is running
adb devices

# Check simulator is running (iOS)
xcrun simctl list devices
```

### Import Errors

```bash
# Check TypeScript compilation
npx tsc --noEmit

# Fix import paths in test files
# Use relative imports: ../../screens/auth/SignInScreen
```

### Mock Issues

```bash
# Check setup.ts is loaded
# Add console.log to setup.ts to verify

# Clear all mocks between tests
beforeEach(() => {
  vi.clearAllMocks();
});
```

---

## References

- **Vitest Docs**: https://vitest.dev/
- **Detox Docs**: https://wix.github.io/Detox/
- **React Native Testing Library**: https://callstack.github.io/react-native-testing-library/
- **Project Standards**: `@docs/standards.md`
- **Testing Requirements**: `@.claude/rules/testing.md`
