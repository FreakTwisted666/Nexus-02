# NEXUS App Test Suite

This directory contains comprehensive test coverage for the NEXUS fleet management app, following Test-Driven Development (TDD) methodology.

## Quick Start

```bash
cd apps/nexus

# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run E2E tests
npx detox test --configuration android.emu.debug
```

## Test Files

### E2E Tests
- `../e2e/smoke-test.e2e.ts` - End-to-end smoke tests (24 test cases)

### Unit Tests
- `../src/__tests__/unit/ScreenImportVerification.test.ts` - Import verification (17 test cases)

### Integration Tests
- `../src/__tests__/integration/NavigationIntegration.test.tsx` - Navigation integration (20+ test cases)

### Existing Screen Tests
- `../src/screens/driver/__tests__ChecklistScreen.test.tsx`
- `../src/screens/driver/__tests__HistoryScreen.test.tsx`

## Documentation

- **[TESTING_GUIDE.md](./TESTING_GUIDE.md)** - Comprehensive testing guide
- **[TDD_SUMMARY.md](./TDD_SUMMARY.md)** - TDD implementation summary
- **[QUICK_START.md](./QUICK_START.md)** - Quick reference card
- **[IMPLEMENTATION_CHECKLIST.md](./IMPLEMENTATION_CHECKLIST.md)** - Step-by-step checklist

## Test Coverage

### Current Status
- **Total Test Files**: 8
- **Total Test Cases**: 65+
- **Estimated Coverage**: ~20% (before implementation fixes)
- **Target Coverage**: 80%+

### Coverage Areas

| Area | Tests | Coverage |
|------|-------|----------|
| Auth Flow | 7 tests | 0% → 80% (target) |
| Navigation | 25 tests | 0% → 80% (target) |
| Manager Screens | 12 tests | 0% → 80% (target) |
| Driver Screens | 8 tests | 12% → 80% (target) |
| Shared Screens | 2 tests | 0% → 80% (target) |

## TDD Workflow

### 1. RED Phase ✅ COMPLETE
Tests written FIRST, expecting failures:
- ✅ E2E smoke tests written
- ✅ Import verification tests written
- ✅ Navigation integration tests written
- ✅ Test infrastructure created

### 2. GREEN Phase ⏳ IN PROGRESS
Run tests and fix implementation:
```bash
npm test  # Will fail - this is expected
```

### 3. FIX Phase ⏳ NEXT
Fix implementation to make tests pass:
- Add test IDs to screens
- Fix broken imports
- Fix navigation issues

### 4. VERIFY Phase ⏳ FUTURE
Verify coverage ≥80%:
```bash
npm run test:coverage
```

## Test Infrastructure

### Mocks
All external dependencies are mocked in `../src/__tests__/setup.ts`:
- Clerk Expo (auth)
- Convex (backend)
- React Navigation
- Expo modules (Location, Battery, Network, etc.)
- React Native components

### Utilities
Navigation mock utilities in `../src/__tests__/utils/navigationMocks.tsx`:
- `renderWithNavigation()` - Render component with navigation context
- `mockNavigation` - Mock navigation object
- `expectNavigateTo()` - Assert navigation was called

## Pending Tasks

### HIGH Priority
1. **Run tests** - Execute test suite to identify failures
2. **Add test IDs** - Add `testID` props to all 15 screens
3. **Fix imports** - Resolve any broken imports

### NORMAL Priority
4. **Fix navigation** - Ensure role-based navigation works
5. **Run E2E** - Execute E2E tests on emulator/device

### LOW Priority
6. **Write component tests** - Tests for ShipmentCard, RouteOverlay
7. **Consolidate components** - Move shared components to shared/
8. **Increase coverage** - Target 80%+ coverage

## Test Quality Checklist

Before marking tests complete:
- [ ] All tests written BEFORE implementation (TDD)
- [ ] All tests currently failing (RED phase)
- [ ] Test IDs added to all interactive elements
- [ ] Mocks properly configured
- [ ] Tests are independent (no shared state)
- [ ] Test names describe what's being tested
- [ ] Assertions are specific and meaningful
- [ ] Coverage ≥80% after GREEN phase

## Troubleshooting

### Tests Not Running
```bash
# Clear Vitest cache
npx vitest --clear-cache

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Import Errors
```bash
# Check TypeScript compilation
npx tsc --noEmit

# Fix import paths in test files
# Use relative imports: ../../screens/auth/SignInScreen
```

### E2E Tests Failing
```bash
# Check Detox installation
npm list detox

# Rebuild app
npx detox build --configuration android.emu.debug

# Check emulator is running
adb devices
```

## References

- **Vitest Docs**: https://vitest.dev/
- **Detox Docs**: https://wix.github.io/Detox/
- **React Native Testing Library**: https://callstack.github.io/react-native-testing-library/
- **Project Standards**: `@docs/standards.md`
- **Testing Requirements**: `@.claude/rules/testing.md`

## Contributing

When adding new tests:

1. **Write test FIRST** (TDD)
2. **Run test** - it should FAIL (RED)
3. **Implement feature** - make test PASS (GREEN)
4. **Refactor** - improve code (IMPROVE)
5. **Verify coverage** - ensure ≥80% (VERIFY)

Do NOT write implementation code before tests!
