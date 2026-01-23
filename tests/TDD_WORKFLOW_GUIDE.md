# TDD Workflow Guide - NEXUS App Merge

## Overview

This guide provides step-by-step instructions for completing the TDD workflow for the NEXUS app merge. We are currently in the **GREEN phase** - implementing code to make tests pass.

## Current Status

- **RED Phase**: ✅ COMPLETE - 65+ test cases written FIRST
- **GREEN Phase**: 🟡 IN PROGRESS - Making tests pass
- **REFACTOR Phase**: ⏳ PENDING - Improving code quality

### Test Summary

| Test Type | Count | Status |
|-----------|-------|--------|
| Unit Tests | 17 | Need to run |
| Integration Tests | 20 | Need to run |
| E2E Tests | 24 | Need to setup |
| **Total** | **65** | **Ready for GREEN phase** |

## Task List

We have **14 tasks** organized in dependency order. Execute them sequentially.

### Task 001: Add testID Props to Auth Screens (HIGH)

**Screens**: SignInScreen, SignUpScreen

**Required testIDs**:
- `SignInScreen`: email-input, password-input, sign-in-button, sign-up-link
- `SignUpScreen`: email-input, password-input, confirm-password-input, sign-up-button, sign-in-link

**How to Add testID**:
```tsx
// Example for SignInScreen.tsx
<TextInput
  testID="email-input"
  placeholder="Email"
  // ... other props
/>

<TouchableOpacity
  testID="sign-in-button"
  onPress={handleSignIn}
>
  <Text>Sign In</Text>
</TouchableOpacity>
```

**Verification**:
```bash
cd apps/nexus
npm test -- src/__tests__/unit/ScreenImportVerification.test.ts
```

**Expected**: All tests pass, no import errors

---

### Task 002: Add testID Props to Driver Screens (HIGH)

**Screens**: RouteScreen, ChecklistScreen, HistoryScreen, PODCaptureScreen

**Required testIDs**:
- `RouteScreen`: route-header, delivery-list, start-route-button, stop-route-button, navigation-button
- `ChecklistScreen`: checklist-header, checklist-items, complete-button, save-button
- `HistoryScreen`: history-list, history-filter, refresh-button
- `PODCaptureScreen`: pod-photo-button, pod-signature-canvas, submit-button, cancel-button

**Pattern**: Same as Task 001

**Verification**: Same as Task 001

---

### Task 003: Add testID Props to Manager Screens (HIGH)

**Screens**: DashboardScreen, LiveMapScreen, ExceptionCenterScreen, AICommandScreen, ShipmentListScreen, ShipmentNewScreen, SettingsScreen, AuditLogViewerScreen

**Required testIDs**: See `tests/TDD_TASKS.json` for full list

**Pattern**: Same as Task 001

**Verification**: Same as Task 001

---

### Task 004: Add testID Props to Shared Screens (HIGH)

**Screens**: LoadingScreen, App.tsx

**Required testIDs**:
- `LoadingScreen`: loading-spinner, loading-text
- `App`: root-view

**Pattern**: Same as Task 001

**Verification**: Same as Task 001

---

### Task 005: Fix Import Errors (HIGH)

**Objective**: Verify all 15 screens + navigation stacks import correctly

**Test**:
```bash
cd apps/nexus
npm test -- src/__tests__/unit/ScreenImportVerification.test.ts
```

**Expected Output**:
```
✓ Auth Screens: Import Verification (2 tests)
✓ Driver Screens: Import Verification (4 tests)
✓ Manager Screens: Import Verification (8 tests)
✓ Shared Screens: Import Verification (1 test)
✓ Navigation Components: Import Verification (4 tests)
✓ Hooks: Import Verification (2 tests)
✓ Screen Count Verification (2 tests)
✓ Dependency Graph Verification (1 test)
✓ TypeScript Type Verification (1 test)
```

**Common Issues & Fixes**:

| Error | Fix |
|-------|-----|
| `Cannot find module '../screens/...'` | Fix relative import path |
| `Cannot find module 'convex/react'` | Install missing dependency: `npm install` |
| `Type 'X' is not assignable to type 'Y'` | Fix TypeScript type |
| `Circular dependency detected` | Refactor to remove circular import |

---

### Task 006: Run Unit Tests (HIGH)

**Objective**: Run all unit tests and document failures

**Test**:
```bash
cd apps/nexus
npm test -- src/__tests__/unit/**/*.test.ts
```

**Expected**: All tests pass (green)

**If Tests Fail**:
1. Record the failure message
2. Categorize the error type
3. Go to Task 008 to fix

---

### Task 007: Run Integration Tests (HIGH)

**Objective**: Run integration tests for navigation

**Test**:
```bash
cd apps/nexus
npm test -- src/__tests__/integration/NavigationIntegration.test.tsx
```

**Expected Output**:
```
✓ Navigation Integration: AuthStack (2 tests)
✓ Navigation Integration: ManagerStack (3 tests)
✓ Navigation Integration: DriverStack (2 tests)
✓ Navigation Integration: Loading State (2 tests)
✓ Navigation Integration: Unknown Role (2 tests)
✓ Navigation Integration: Error Handling (2 tests)
✓ Navigation Integration: Role Transitions (2 tests)
✓ Navigation Integration: Screen Navigation (2 tests)
```

**If Tests Fail**:
1. Record the failure message
2. Categorize by navigation stack
3. Go to Task 009 to fix

---

### Task 008: Fix Test Failures - Unit Tests (NORMAL)

**Objective**: Fix all failing unit tests

**Fix Strategy** (in order):
1. Fix import errors first
2. Fix type errors second
3. Fix assertion errors third
4. Fix timeout errors last

**Re-run After Each Fix**:
```bash
npm test -- src/__tests__/unit/**/*.test.ts
```

**Expected**: 100% pass rate

---

### Task 009: Fix Test Failures - Integration Tests (NORMAL)

**Objective**: Fix all failing integration tests

**Common Issues**:

| Issue | Fix Location |
|-------|--------------|
| Mock not configured | `src/__tests__/setup.ts` |
| Navigation stack error | `src/navigation/*.tsx` |
| Role-based routing error | `src/hooks/useUserRole.ts` |
| Auth state error | `src/navigation/AuthStack.tsx` |

**Re-run After Each Fix**:
```bash
npm test -- src/__tests__/integration/NavigationIntegration.test.tsx
```

**Expected**: 100% pass rate

---

### Task 010: Generate Coverage Report (NORMAL)

**Objective**: Verify >=80% test coverage

**Test**:
```bash
cd apps/nexus
npm run test:coverage
```

**Expected Output**:
```
----------|---------|----------|---------|---------|-------------------
File      | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
----------|---------|----------|---------|---------|-------------------
All files |   80.00 |    75.00 |   80.00 |   80.00 |
----------|---------|----------|---------|---------|-------------------
```

**Thresholds**:
- Lines: 80%
- Functions: 80%
- Branches: 75%
- Statements: 80%

**If Below Threshold**:
1. Identify uncovered files
2. Go to Task 011 to add more tests

---

### Task 011: Add Tests to Reach 80% Coverage (CONDITIONAL)

**Condition**: Only if Task 010 finds coverage <80%

**Priority Areas**:
- Business logic (Convex queries/mutations)
- Navigation routing
- Authentication flow
- GPS tracking
- Offline storage

**Final Verification**:
```bash
npm run test:coverage
```

**Expected**: All metrics >=80%

---

### Task 012: Setup Detox E2E Testing (LOW)

**Objective**: Configure Detox for E2E testing

**Setup**:
```bash
# Install Detox CLI
npm install -g detox-cli

# Build test app
cd apps/nexus
detox build --configuration android.emu.debug
```

**Note**: E2E tests are lower priority. Focus on unit/integration tests first.

---

### Task 013: Run E2E Smoke Tests (LOW)

**Objective**: Verify app works end-to-end

**Test**:
```bash
cd apps/nexus
detox test --configuration android.emu.debug
```

**Expected**: All 24 E2E tests pass

---

### Task 014: Final Verification (HIGH)

**Objective**: Verify ALL tests pass

**Test Commands**:
```bash
cd apps/nexus

# Unit + Integration tests
npm test

# Coverage report
npm run test:coverage

# E2E tests (if configured)
detox test
```

**Final Checklist**:
- [ ] All tests pass (green)
- [ ] Coverage >=80%
- [ ] No failing tests
- [ ] No skipped tests (unless E2E)
- [ ] No console errors
- [ ] No TypeScript errors
- [ ] All testIDs present
- [ ] All screens import correctly

**Exit Criteria**: Only proceed when ALL checks pass

---

## Quick Reference

### Common Commands

```bash
# Run all tests
cd apps/nexus && npm test

# Run unit tests only
npm test -- src/__tests__/unit/**/*.test.ts

# Run integration tests only
npm test -- src/__tests__/integration/**/*.test.tsx

# Run with coverage
npm run test:coverage

# Run specific test file
npm test -- ScreenImportVerification.test.ts

# Run in watch mode
npm run test:watch

# Run in UI mode
npm run test:ui
```

### Test File Locations

- Unit tests: `apps/nexus/src/__tests__/unit/`
- Integration tests: `apps/nexus/src/__tests__/integration/`
- E2E tests: `apps/nexus/e2e/`
- Test setup: `apps/nexus/src/__tests__/setup.ts`

### Key Files

- Task list: `tests/TDD_TASKS.json`
- This guide: `tests/TDD_WORKFLOW_GUIDE.md`
- Test config: `apps/nexus/vitest.config.ts`
- Package.json: `apps/nexus/package.json`

---

## Troubleshooting

### Vitest Won't Run on Windows

**Issue**: Cannot run vitest via Bash tool due to Windows output issues

**Workaround**: Run tests manually in PowerShell:
```powershell
cd apps/nexus
npm test
```

### Import Errors

**Issue**: `Cannot find module`

**Fixes**:
1. Check file path is correct
2. Install missing dependencies: `npm install`
3. Run TypeScript check: `npx tsc --noEmit`

### Test Timeouts

**Issue**: Tests timeout after 30 seconds

**Fixes**:
1. Increase timeout in vitest.config.ts: `testTimeout: 60000`
2. Fix async operations in code
3. Remove infinite loops

### Mock Configuration Errors

**Issue**: `Mock is not a function`

**Fixes**:
1. Check mock is configured in `src/__tests__/setup.ts`
2. Verify mock signature matches actual function
3. Update mock if function signature changed

---

## Success Metrics

When all tasks are complete:

- ✅ 65+ tests pass (unit + integration + E2E)
- ✅ Test coverage >=80%
- ✅ All testIDs present
- ✅ All screens import correctly
- ✅ Navigation works for all roles
- ✅ Zero console errors
- ✅ Zero TypeScript errors

---

## Next Steps After GREEN Phase

Once all tests pass (GREEN phase complete), proceed to:

1. **REFACTOR Phase**: Improve code quality while keeping tests green
2. **Performance Optimization**: Profile and optimize critical paths
3. **Documentation**: Update README and API docs
4. **Deployment**: Deploy to production

---

## Questions?

Refer to:
- `@SPEC.md` - Complete system architecture
- `@.claude/rules/testing.md` - Testing requirements
- `@.claude/rules/nexus/testing.md` - NEXUS-specific testing patterns
- `tests/TDD_TASKS.json` - Detailed task list
