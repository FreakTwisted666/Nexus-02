# NEXUS TDD Implementation Checklist

## Pre-Implementation Checks (Run Tests First)

### Step 1: Run Unit Tests
```bash
cd apps/nexus
npm test
```

**Expected**: Tests will FAIL (this is the RED phase of TDD)

**Mark complete when**:
- [ ] Tests have run
- [ ] Failures documented
- [ ] List of broken imports identified
- [ ] List of missing test IDs identified

### Step 2: Run Import Verification Test
```bash
npx vitest run src/__tests__/unit/ScreenImportVerification.test.ts
```

**Expected**: Some screens may fail to import

**Mark complete when**:
- [ ] All 15 screens import successfully
- [ ] All navigation components import
- [ ] All hooks import
- [ ] No circular dependencies

---

## Implementation Tasks (Fix to Make Tests Pass)

### Task 1: Add Test IDs to Screens

**Priority**: HIGH (required for E2E tests)

For each screen, add `testID` props to interactive elements:

#### Auth Screens (2)
- [ ] **SignInScreen.tsx**
  - [ ] Add `testID="email-input"` to email field
  - [ ] Add `testID="password-input"` to password field
  - [ ] Add `testID="sign-in-button"` to sign in button

- [ ] **SignUpScreen.tsx**
  - [ ] Add `testID="email-input"` to email field
  - [ ] Add `testID="password-input"` to password field
  - [ ] Add `testID="sign-up-button"` to sign up button

#### Driver Screens (4)
- [ ] **RouteScreen.tsx**
  - [ ] Add `testID="checklist-button"` to checklist button
  - [ ] Add `testID="history-button"` to history button
  - [ ] Add `testID="pod-capture-button"` to POD button
  - [ ] Add `testID="sign-out-button"` to sign out button

- [ ] **ChecklistScreen.tsx** (already has tests)
  - [ ] Verify test IDs present

- [ ] **HistoryScreen.tsx** (already has tests)
  - [ ] Verify test IDs present

- [ ] **PODCaptureScreen.tsx**
  - [ ] Add `testID="capture-photo-button"` to photo button
  - [ ] Add `testID="signature-canvas"` to signature pad
  - [ ] Add `testID="submit-pod-button"` to submit button

#### Manager Screens (8)
- [ ] **DashboardScreen.tsx**
  - [ ] Add `testID="live-map-button"` to live map button
  - [ ] Add `testID="exception-center-button"` to exception button
  - [ ] Add `testID="ai-command-button"` to AI button
  - [ ] Add `testID="shipments-button"` to shipments button
  - [ ] Add `testID="settings-button"` to settings button
  - [ ] Add `testID="audit-logs-button"` to audit logs button
  - [ ] Add `testID="sign-out-button"` to sign out button

- [ ] **LiveMapScreen.tsx**
  - [ ] Add `testID="map-view"` to map component
  - [ ] Add `testID="back-button"` to back button

- [ ] **ExceptionCenterScreen.tsx**
  - [ ] Add `testID="exception-list"` to exception list
  - [ ] Add `testID="resolve-button"` to resolve button

- [ ] **AICommandScreen.tsx**
  - [ ] Add `testID="ai-input"` to AI input field
  - [ ] Add `testID="send-command-button"` to send button

- [ ] **ShipmentListScreen.tsx**
  - [ ] Add `testID="shipment-list"` to shipment list
  - [ ] Add `testID="new-shipment-button"` to new shipment button
  - [ ] Add `testID="shipment-item"` to shipment items

- [ ] **ShipmentNewScreen.tsx**
  - [ ] Add `testID="customer-input"` to customer input
  - [ ] Add `testID="address-input"` to address input
  - [ ] Add `testID="create-shipment-button"` to create button

- [ ] **SettingsScreen.tsx**
  - [ ] Add `testID="profile-section"` to profile section
  - [ ] Add `testID="notifications-toggle"` to notifications toggle
  - [ ] Add `testID="sign-out-button"` to sign out button

- [ ] **AuditLogViewerScreen.tsx**
  - [ ] Add `testID="audit-log-list"` to audit log list
  - [ ] Add `testID="filter-button"` to filter button

#### Shared Screens (1)
- [ ] **LoadingScreen.tsx**
  - [ ] Add `testID="loading-indicator"` to loading indicator

### Task 2: Fix Import Errors (if any)

Run the import verification test to identify broken imports:
```bash
npx vitest run src/__tests__/unit/ScreenImportVerification.test.ts
```

**Mark complete when**:
- [ ] All screens import without errors
- [ ] All navigation components import
- [ ] All hooks import
- [ ] No TypeScript compilation errors

### Task 3: Fix Navigation Issues (if any)

Run the navigation integration test:
```bash
npx vitest run src/__tests__/integration/NavigationIntegration.test.tsx
```

**Mark complete when**:
- [ ] AuthStack renders correctly
- [ ] ManagerStack renders for manager role
- [ ] DriverStack renders for driver role
- [ ] LoadingScreen renders during role fetch
- [ ] Role transitions work
- [ ] Back navigation works

---

## Post-Implementation Checks (Verify Tests Pass)

### Step 1: Re-run All Tests
```bash
npm test
```

**Mark complete when**:
- [ ] All unit tests pass (green)
- [ ] All integration tests pass (green)
- [ ] No skipped tests
- [ ] No test failures

### Step 2: Run E2E Tests
```bash
# Build app
npx detox build --configuration android.emu.debug

# Run tests
npx detox test --configuration android.emu.debug
```

**Mark complete when**:
- [ ] App launches without crashing
- [ ] Sign in flow works
- [ ] Manager navigation works
- [ ] Driver navigation works
- [ ] All screens accessible
- [ ] Performance benchmarks met

### Step 3: Check Coverage
```bash
npm run test:coverage
```

**Mark complete when**:
- [ ] Statements ≥ 80%
- [ ] Functions ≥ 80%
- [ ] Branches ≥ 75%
- [ ] Lines ≥ 80%

---

## Optional: Refactoring (After Tests Pass)

### Task 3: Component Consolidation (LOW Priority)

**Write Tests First**:
- [ ] Write tests for ShipmentCard component
- [ ] Write tests for RouteOverlay component

**Consolidate**:
- [ ] Move ShipmentCard to `src/components/shared/`
- [ ] Move RouteOverlay to `src/components/shared/`
- [ ] Update imports in all screens that use these components

**Verify**:
- [ ] All tests still pass
- [ ] No broken imports
- [ ] Coverage maintained

---

## Final Verification

### Code Quality
- [ ] Linting passes (`npm run lint`)
- [ ] Type checking passes (`npx tsc --noEmit`)
- [ ] No console errors
- [ ] No console.log statements (use logger instead)

### Documentation
- [ ] TEST_CASES.md updated (if new tests added)
- [ ] Component documentation updated (if consolidated)

### Git Commit
- [ ] All changes committed
- [ ] Commit message follows conventional format
- [ ] Tests pass in CI/CD

---

## Success Criteria

### Task 1: E2E Smoke Test (HIGH) - mknx1jk1545
- [ ] All 24 E2E tests pass
- [ ] App launches in <3 seconds
- [ ] Auth flow completes in <2 seconds
- [ ] All screens accessible via navigation

### Task 2: Import Verification (NORMAL) - mknx1jm2b58
- [ ] All 15 screens import successfully
- [ ] All navigation components import
- [ ] All hooks import
- [ ] No circular dependencies

### Task 3: Component Consolidation (LOW) - mknx1jhqc84
- [ ] Tests written for ShipmentCard
- [ ] Tests written for RouteOverlay
- [ ] Components moved to shared/
- [ ] Imports updated
- [ ] Tests still pass

---

## Notes

- **TDD Workflow**: Tests → Fail → Fix → Pass → Refactor
- **No Implementation Before Tests**: Do NOT fix code until tests are written and run
- **Mock External Dependencies**: All external services mocked in `src/__tests__/setup.ts`
- **Test Independence**: Each test should run in isolation
- **Coverage Threshold**: 80% minimum (enforced in vitest.config.ts)

---

## Commands Reference

```bash
# Run tests
npm test

# Coverage
npm run test:coverage

# Specific test
npx vitest run <test-file>

# E2E tests
npx detox test --configuration android.emu.debug

# Clear cache
npx vitest --clear-cache

# Type check
npx tsc --noEmit

# Lint
npm run lint
```
