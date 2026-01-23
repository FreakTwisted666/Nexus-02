# TDD Task Generation - NEXUS App Merge

## Summary

As the **TDD-guide agent**, I have generated comprehensive AgentOS tasks for finalizing the NEXUS app merge following strict Test-Driven Development methodology.

## What Was Created

### 1. Task Definitions (`tests/TDD_TASKS.json`)
- **14 structured tasks** in dependency order
- Each task includes: title, assignee, priority, dependencies, success criteria, verification commands
- Covers: testID props, import fixes, test execution, failure fixes, coverage verification, E2E setup

### 2. Workflow Guide (`tests/TDD_WORKFLOW_GUIDE.md`)
- Comprehensive step-by-step instructions
- Code examples for adding testID props
- Common error fixes and troubleshooting
- Quick reference commands

### 3. Quick Checklist (`tests/TDD_CHECKLIST.md`)
- Printable task checklist
- Pre-flight checks
- Test results template
- Quick command reference

### 4. AgentOS Summary (`tests/TDD_AGENTOS_SUMMARY.md`)
- Executive summary for AgentOS integration
- Brain MCP memory storage recommendations
- Task dependency graph
- Success metrics

### 5. Verification Scripts
- **Linux/Mac**: `tests/tdd-verify.sh` (executable)
- **Windows**: `tests/tdd-verify.bat`
- Automated verification of testID props, imports, tests, and coverage

## Current Status

- **Phase**: GREEN (implementing to pass tests)
- **RED Phase**: ✅ COMPLETE - 65+ tests written FIRST
- **Tests Created**: 65 total
  - 17 unit tests (ScreenImportVerification)
  - 20 integration tests (NavigationIntegration)
  - 24 E2E tests (smoke-test.e2e)
- **Coverage Target**: 80%

## Task Breakdown

### Phase 1: Add testID Props (Tasks 001-004)
- **Task 001**: Auth screens (SignIn, SignUp)
- **Task 002**: Driver screens (Route, Checklist, History, POD)
- **Task 003**: Manager screens (8 screens)
- **Task 004**: Shared screens (Loading, App)

### Phase 2: Fix Imports (Task 005)
- Run import verification tests
- Fix all import errors
- Verify all 15 screens load correctly

### Phase 3: Run Tests (Tasks 006-007)
- **Task 006**: Run unit tests (17 tests)
- **Task 007**: Run integration tests (20 tests)

### Phase 4: Fix Failures (Tasks 008-009)
- **Task 008**: Fix unit test failures
- **Task 009**: Fix integration test failures

### Phase 5: Coverage (Tasks 010-011)
- **Task 010**: Generate coverage report
- **Task 011**: Add tests if coverage <80% (conditional)

### Phase 6: E2E Tests (Tasks 012-013) - Optional
- **Task 012**: Setup Detox
- **Task 013**: Run E2E smoke tests

### Phase 7: Final Verification (Task 014)
- Verify ALL tests pass
- Verify coverage >=80%
- Verify zero errors

## Screen Inventory

### Auth Screens (2)
1. SignInScreen.tsx - needs: email-input, password-input, sign-in-button, sign-up-link
2. SignUpScreen.tsx - needs: email-input, password-input, confirm-password-input, sign-up-button, sign-in-link

### Driver Screens (4)
3. RouteScreen.tsx - needs: route-header, delivery-list, start-route-button, stop-route-button, navigation-button
4. ChecklistScreen.tsx - needs: checklist-header, checklist-items, complete-button, save-button
5. HistoryScreen.tsx - needs: history-list, history-filter, refresh-button
6. PODCaptureScreen.tsx - needs: pod-photo-button, pod-signature-canvas, submit-button, cancel-button

### Manager Screens (8)
7. DashboardScreen.tsx - needs: dashboard-stats, active-routes, live-map-button, exception-center-button, ai-command-button, shipments-button, settings-button, audit-logs-button
8. LiveMapScreen.tsx - needs: map-view, driver-markers, route-polylines, refresh-button
9. ExceptionCenterScreen.tsx - needs: exception-list, resolve-button, filter-button, assign-driver-button
10. AICommandScreen.tsx - needs: ai-input, send-button, response-area, clear-button
11. ShipmentListScreen.tsx - needs: shipment-list, filter-button, new-shipment-button, search-input
12. ShipmentNewScreen.tsx - needs: customer-input, destination-input, package-details-input, create-button, cancel-button
13. SettingsScreen.tsx - needs: settings-list, sign-out-button, profile-section
14. AuditLogViewerScreen.tsx - needs: audit-log-list, filter-button, export-button, date-range-picker

### Shared Screens (1)
15. LoadingScreen.tsx - needs: loading-spinner, loading-text
16. App.tsx - needs: root-view

**Total: 15 screens + App.tsx**

## How to Add testID Props

### Pattern
Every interactive element needs a `testID` prop for E2E testing:

```tsx
// TextInput example
<TextInput
  testID="email-input"
  placeholder="Email"
  value={email}
  onChangeText={setEmail}
/>

// TouchableOpacity example
<TouchableOpacity
  testID="sign-in-button"
  onPress={handleSignIn}
>
  <Text>Sign In</Text>
</TouchableOpacity>

// Button example
<TouchableOpacity
  testID="submit-button"
  onPress={handleSubmit}
>
  <Text>Submit</Text>
</TouchableOpacity>
```

### Example: SignInScreen.tsx

```tsx
// Before
<TextInput
  placeholder="Email"
  value={email}
  onChangeText={setEmail}
/>

// After
<TextInput
  testID="email-input"
  placeholder="Email"
  value={email}
  onChangeText={setEmail}
/>
```

## Quick Start Commands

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

# Check TypeScript
npx tsc --noEmit

# Run verification script (Linux/Mac)
cd .. && bash tests/tdd-verify.sh

# Run verification script (Windows)
cd .. && tests\tdd-verify.bat
```

## Verification Scripts

Two automated verification scripts are provided:

### Linux/Mac
```bash
bash tests/tdd-verify.sh
```

### Windows
```cmd
tests\tdd-verify.bat
```

These scripts will:
1. Check for testID props in all screens
2. Run import verification tests
3. Run unit tests
4. Run integration tests
5. Generate coverage report

## Success Metrics

### Completion Criteria
- [ ] 65+ tests pass (100% pass rate)
- [ ] Coverage >=80% (lines, functions, branches, statements)
- [ ] All testIDs present (15 screens)
- [ ] All screens import correctly (0 import errors)
- [ ] Navigation works for all roles (manager, driver, admin)
- [ ] Zero console errors
- [ ] Zero TypeScript errors

### Quality Gates
Each task must meet its success criteria before proceeding to the next task.

## Brain MCP Memory Storage

Store these key facts in AgentOS memory:

```
Remember: "NEXUS app merge TDD - GREEN phase in progress"
Remember: "65 tests written first (17 unit, 20 integration, 24 E2E)"
Remember: "15 screens need testID props for E2E testing"
Remember: "Coverage target is 80% - enforce strictly"
Remember: "Tests located in apps/nexus/src/__tests__/"
Remember: "Test files: ScreenImportVerification.test.ts, NavigationIntegration.test.tsx, smoke-test.e2e.ts"
Remember: "TDD workflow: RED complete, GREEN in progress, REFACTOR pending"
Remember: "All interactive elements need testID props (TextInput, TouchableOpacity, Button)"
Remember: "Vitest config: apps/nexus/vitest.config.ts with 80% coverage thresholds"
Remember: "Test setup: apps/nexus/src/__tests__/setup.ts with comprehensive mocks"
```

## Next Actions

1. **Execute Task 001**: Add testID props to Auth screens
   - Edit `apps/nexus/src/screens/auth/SignInScreen.tsx`
   - Edit `apps/nexus/src/screens/auth/SignUpScreen.tsx`
   - Verify: `npm test -- ScreenImportVerification.test.ts`

2. **Execute Task 002**: Add testID props to Driver screens
   - Edit 4 driver screen files
   - Verify: `npm test -- ScreenImportVerification.test.ts`

3. **Execute Task 003**: Add testID props to Manager screens
   - Edit 8 manager screen files
   - Verify: `npm test -- ScreenImportVerification.test.ts`

4. **Execute Task 004**: Add testID props to Shared screens
   - Edit LoadingScreen.tsx and App.tsx
   - Verify: `npm test -- ScreenImportVerification.test.ts`

5. **Execute Task 005**: Fix import errors
   - Run: `npm test -- ScreenImportVerification.test.ts`
   - Fix any import errors
   - Re-run until all pass (24/24 tests)

## Related Documentation

- **Full Guide**: `tests/TDD_WORKFLOW_GUIDE.md`
- **Checklist**: `tests/TDD_CHECKLIST.md`
- **Tasks**: `tests/TDD_TASKS.json`
- **Summary**: `tests/TDD_AGENTOS_SUMMARY.md`
- **Project**: `@SPEC.md`, `@CLAUDE.md`
- **Testing**: `@.claude/rules/testing.md`, `@.claude/rules/nexus/testing.md`

## TDD Philosophy

### Why Tests First?
1. **Documentation**: Tests describe expected behavior
2. **Design**: Writing tests first forces better design
3. **Safety**: Refactor without fear of breaking things
4. **Confidence**: Deploy with confidence everything works

### The Red-Green-Refactor Cycle
1. **RED**: Write a failing test (✅ DONE - 65 tests)
2. **GREEN**: Write minimal code to pass (🟡 IN PROGRESS)
3. **REFACTOR**: Improve code while tests pass (⏳ PENDING)

### Current Focus
We are in **GREEN phase** - implementing code to make the 65 tests pass.

## Troubleshooting

### Issue: Vitest won't run on Windows
**Workaround**: Run tests manually in PowerShell, not via Bash tool

### Issue: Import errors
**Fix**: Check relative paths, install missing deps, run TypeScript check

### Issue: Test timeouts
**Fix**: Increase timeout in vitest.config.ts: `testTimeout: 60000`

### Issue: Mock configuration errors
**Fix**: Verify mocks in `src/__tests__/setup.ts`

## AgentOS Integration

### Task Storage
Tasks are stored in `tests/TDD_TASKS.json` for easy integration with AgentOS Brain MCP.

### Task Tracking
Update AgentOS tasks.json as work progresses:
- Mark tasks complete as they finish
- Store learnings in memory
- Track coverage metrics
- Document any blockers

### Quality Enforcement
- Do NOT skip any tasks
- Do NOT proceed if tests fail
- Do NOT accept <80% coverage
- Do NOT mark complete without verification

---

**Generated**: 2026-01-21
**Agent**: TDD-guide
**Status**: Ready for execution
**Next**: Execute Task 001 (Add testID props to Auth screens)
