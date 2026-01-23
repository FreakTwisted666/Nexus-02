# NEXUS Testing Quick Reference

## Run Tests

### Unit Tests
```bash
cd apps/nexus
npm test                              # Run all tests
npm run test:watch                    # Watch mode
npm run test:coverage                 # With coverage report
npx vitest run --reporter=verbose     # Verbose output
```

### Specific Test Files
```bash
npx vitest run src/__tests__/unit/ScreenImportVerification.test.ts
npx vitest run src/__tests__/integration/NavigationIntegration.test.tsx
npx vitest run src/screens/driver/__tests__ChecklistScreen.test.tsx
```

### E2E Tests
```bash
# Android
npx detox build --configuration android.emu.debug
npx detox test --configuration android.emu.debug

# iOS (macOS only)
npx detox build --configuration ios.sim.debug
npx detox test --configuration ios.sim.debug
```

## Test Files Created

### E2E Tests (24 tests)
- `e2e/smoke-test.e2e.ts`

### Unit Tests (17+ tests)
- `src/__tests__/unit/ScreenImportVerification.test.ts`

### Integration Tests (20+ tests)
- `src/__tests__/integration/NavigationIntegration.test.tsx`

### Existing Tests
- `src/screens/driver/__tests__ChecklistScreen.test.tsx`
- `src/screens/driver/__tests__HistoryScreen.test.tsx`

## Test IDs Required

Add these `testID` props to your screens:

### Auth Screens
- `email-input`
- `password-input`
- `sign-in-button`

### Manager Stack
- `live-map-button`
- `exception-center-button`
- `ai-command-button`
- `shipments-button`
- `new-shipment-button`
- `settings-button`
- `audit-logs-button`
- `sign-out-button`

### Driver Stack
- `checklist-button`
- `history-button`
- `pod-capture-button`

### Map
- `map-view`

## TDD Workflow

```
1. RED   → Write tests first (DONE ✅)
2. GREEN → Run tests, expect failures
3. FIX   → Fix implementation to pass tests
4. REF   → Refactor code
5. VERIFY→ Check coverage ≥80%
```

## Current Status

- ✅ Tests written (RED phase)
- ⏳ Run tests to see failures
- ⏳ Fix implementation
- ⏳ Verify coverage

## Coverage Target

**Minimum**: 80% for statements, functions, branches, lines

## Troubleshooting

```bash
# Clear cache
npx vitest --clear-cache

# Reinstall deps
rm -rf node_modules package-lock.json
npm install

# Type check
npx tsc --noEmit
```

## Documentation

- Full Guide: `@apps/nexus/tests/TESTING_GUIDE.md`
- TDD Summary: `@apps/nexus/tests/TDD_SUMMARY.md`
- Project Standards: `@docs/standards.md`
