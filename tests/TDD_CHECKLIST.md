# TDD Quick-Start Checklist - NEXUS App Merge

## Status: GREEN Phase 🟡

### Pre-Flight Checklist

Before starting any tasks:

- [ ] Read `tests/TDD_WORKFLOW_GUIDE.md`
- [ ] Read `tests/TDD_TASKS.json`
- [ ] Verify Node.js is installed: `node --version`
- [ ] Verify npm is installed: `npm --version`
- [ ] Navigate to app directory: `cd apps/nexus`
- [ ] Install dependencies: `npm install`
- [ ] Verify TypeScript: `npx tsc --version`

---

## Task Checklist

Execute tasks in order. Check off each when complete.

### Phase 1: Add testID Props (Tasks 001-004)

- [ ] **Task 001**: Add testID to Auth Screens
  - [ ] SignInScreen.tsx
  - [ ] SignUpScreen.tsx
  - [ ] Verify: `npm test -- ScreenImportVerification.test.ts`

- [ ] **Task 002**: Add testID to Driver Screens
  - [ ] RouteScreen.tsx
  - [ ] ChecklistScreen.tsx
  - [ ] HistoryScreen.tsx
  - [ ] PODCaptureScreen.tsx
  - [ ] Verify: `npm test -- ScreenImportVerification.test.ts`

- [ ] **Task 003**: Add testID to Manager Screens
  - [ ] DashboardScreen.tsx
  - [ ] LiveMapScreen.tsx
  - [ ] ExceptionCenterScreen.tsx
  - [ ] AICommandScreen.tsx
  - [ ] ShipmentListScreen.tsx
  - [ ] ShipmentNewScreen.tsx
  - [ ] SettingsScreen.tsx
  - [ ] AuditLogViewerScreen.tsx
  - [ ] Verify: `npm test -- ScreenImportVerification.test.ts`

- [ ] **Task 004**: Add testID to Shared Screens
  - [ ] LoadingScreen.tsx
  - [ ] App.tsx
  - [ ] Verify: `npm test -- ScreenImportVerification.test.ts`

---

### Phase 2: Fix Imports (Task 005)

- [ ] **Task 005**: Fix Import Errors
  - [ ] Run: `npm test -- ScreenImportVerification.test.ts`
  - [ ] Record all failures
  - [ ] Fix import errors
  - [ ] Fix type errors
  - [ ] Remove circular dependencies
  - [ ] Re-run until all pass
  - [ ] Expected: 24/24 tests pass

---

### Phase 3: Run Tests (Tasks 006-007)

- [ ] **Task 006**: Run Unit Tests
  - [ ] Run: `npm test -- src/__tests__/unit/**/*.test.ts`
  - [ ] Record all failures
  - [ ] If all pass: ✅ Mark complete
  - [ ] If any fail: Proceed to Task 008

- [ ] **Task 007**: Run Integration Tests
  - [ ] Run: `npm test -- src/__tests__/integration/NavigationIntegration.test.tsx`
  - [ ] Record all failures
  - [ ] If all pass: ✅ Mark complete
  - [ ] If any fail: Proceed to Task 009

---

### Phase 4: Fix Failures (Tasks 008-009)

- [ ] **Task 008**: Fix Unit Test Failures
  - [ ] Fix import errors first
  - [ ] Fix type errors second
  - [ ] Fix assertion errors third
  - [ ] Fix timeout errors last
  - [ ] Re-run: `npm test -- src/__tests__/unit/**/*.test.ts`
  - [ ] Expected: 100% pass rate

- [ ] **Task 009**: Fix Integration Test Failures
  - [ ] Fix mock configurations in setup.ts
  - [ ] Fix navigation stack implementations
  - [ ] Fix role-based routing logic
  - [ ] Fix auth state transitions
  - [ ] Re-run: `npm test -- src/__tests__/integration/NavigationIntegration.test.tsx`
  - [ ] Expected: 100% pass rate

---

### Phase 5: Coverage (Tasks 010-011)

- [ ] **Task 010**: Generate Coverage Report
  - [ ] Run: `npm run test:coverage`
  - [ ] Check lines >= 80%
  - [ ] Check functions >= 80%
  - [ ] Check branches >= 75%
  - [ ] Check statements >= 80%
  - [ ] If all pass: ✅ Skip Task 011
  - [ ] If any fail: Proceed to Task 011

- [ ] **Task 011**: Add Tests to Reach 80% (Conditional)
  - [ ] Identify uncovered files
  - [ ] Add tests for business logic
  - [ ] Add tests for navigation
  - [ ] Add tests for auth flow
  - [ ] Re-run: `npm run test:coverage`
  - [ ] Expected: All metrics >=80%

---

### Phase 6: E2E Tests (Tasks 012-013) - OPTIONAL

- [ ] **Task 012**: Setup Detox (Skip if not needed)
  - [ ] Install Detox CLI
  - [ ] Configure detox.config.js
  - [ ] Build test app
  - [ ] Verify emulator running

- [ ] **Task 013**: Run E2E Tests (Skip if not needed)
  - [ ] Run: `detox test`
  - [ ] Verify app launches
  - [ ] Verify auth flow
  - [ ] Verify navigation

---

### Phase 7: Final Verification (Task 014)

- [ ] **Task 014**: Final Verification
  - [ ] Run: `npm test` (all unit + integration)
  - [ ] Run: `npm run test:coverage`
  - [ ] Verify: All tests pass
  - [ ] Verify: Coverage >=80%
  - [ ] Verify: No console errors
  - [ ] Verify: No TypeScript errors
  - [ ] Verify: All testIDs present
  - [ ] Verify: All screens import

---

## Final Exit Criteria

Before marking TDD workflow complete:

- [ ] Unit tests: 100% pass
- [ ] Integration tests: 100% pass
- [ ] Coverage: >=80% on all metrics
- [ ] Zero failing tests
- [ ] Zero console errors
- [ ] Zero TypeScript errors
- [ ] All testIDs present
- [ ] All screens import correctly

---

## Quick Commands Reference

```bash
# Navigate to app
cd apps/nexus

# Run all tests
npm test

# Run unit tests
npm test -- src/__tests__/unit/**/*.test.ts

# Run integration tests
npm test -- src/__tests__/integration/NavigationIntegration.test.tsx

# Run with coverage
npm run test:coverage

# Run specific test
npm test -- ScreenImportVerification.test.ts

# Run in watch mode
npm run test:watch

# TypeScript check
npx tsc --noEmit
```

---

## Test Results Template

Copy this template to track your progress:

```
=== TEST RESULTS ===

Date: ___________
Time: ___________

Task 001 (Auth Screens testID): [ ] PASS [ ] FAIL
Task 002 (Driver Screens testID): [ ] PASS [ ] FAIL
Task 003 (Manager Screens testID): [ ] PASS [ ] FAIL
Task 004 (Shared Screens testID): [ ] PASS [ ] FAIL
Task 005 (Import Errors): [ ] PASS (___/24) [ ] FAIL
Task 006 (Unit Tests): [ ] PASS (___/17) [ ] FAIL
Task 007 (Integration Tests): [ ] PASS (___/20) [ ] FAIL
Task 008 (Fix Unit Tests): [ ] COMPLETE [ ] IN PROGRESS
Task 009 (Fix Integration Tests): [ ] COMPLETE [ ] IN PROGRESS
Task 010 (Coverage): [ ] PASS (>=80%) [ ] FAIL (<___%)

LINES: ___%
FUNCTIONS: ___%
BRANCHES: ___%
STATEMENTS: ___%

Task 011 (Add Tests): [ ] N/A [ ] COMPLETE [ ] IN PROGRESS

Task 014 (Final Verification): [ ] PASS [ ] FAIL

NOTES:
_________________________________________
_________________________________________
_________________________________________
```

---

## Troubleshooting Quick Fixes

### Tests won't run
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Import errors
```bash
# Check TypeScript
npx tsc --noEmit

# Fix any type errors
```

### Timeout errors
```bash
# Edit vitest.config.ts
testTimeout: 60000  # Increase to 60s
```

### Mock errors
```bash
# Check setup.ts
cat src/__tests__/setup.ts

# Verify all mocks are configured
```

---

## Next Steps After Completion

Once all tasks are complete:

1. ✅ **GREEN Phase Complete** - All tests pass
2. ⏭️ **REFACTOR Phase** - Improve code quality
3. 📝 **Update Documentation** - Document changes
4. 🚀 **Prepare for Deployment** - Production readiness

---

## Questions?

- Full guide: `tests/TDD_WORKFLOW_GUIDE.md`
- Task details: `tests/TDD_TASKS.json`
- Project docs: `@SPEC.md`, `@CLAUDE.md`
- Testing rules: `@.claude/rules/testing.md`
