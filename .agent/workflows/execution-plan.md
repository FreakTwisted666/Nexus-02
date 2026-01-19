---
description: Execute 93 pending NEXUS tasks in prioritized 6-phase workflow
---

# NEXUS Execution Plan Workflow

This workflow executes 93 pending tasks in dependency order across 6 phases.

## Phase 1: Build Blockers (9 tasks) - 30 min
**Must complete first - blocks all other work**

// turbo-all
```bash
# Rename .ts → .tsx files
cd c:/Users/Twisted/Desktop/Nexus-02
git mv apps/manager/src/__tests__/utils/navigationMocks.ts apps/manager/src/__tests__/utils/navigationMocks.tsx
git mv apps/manager/src/services/convexClient.ts apps/manager/src/services/convexClient.tsx
git mv apps/driver/src/__tests__/utils/navigationMocks.ts apps/driver/src/__tests__/utils/navigationMocks.tsx
```

1. Fix `apps/manager/src/screens/__tests__/AICommandScreen.test.tsx`:
   - Replace `<testID={...}>` with `<View testID={...}>`

2. Fix `apps/driver/src/screens/HistoryScreen.tsx`:
   - Delete lines 52-60 (orphaned duplicate type fields)
   - Replace `useRouter()` with `useNavigation()` from `@react-navigation/native`

3. Fix `apps/driver/src/screens/__tests__/PODCaptureScreen.test.tsx`:
   - Replace `<testID={...}>` with `<View testID={...}>`

4. Fix `apps/driver/e2e/route-navigation.test.ts`:
   - Add missing `)` on line 167

// turbo
5. Verify builds:
```bash
cd apps/manager && npx tsc --noEmit
cd ../driver && npx tsc --noEmit
```

---

## Phase 2: Testing Infrastructure (10 tasks) - 2 hours

1. [T001] Create `vitest.config.ts` in root
2. [T002] Create `convex/vitest.config.ts`
3. [T003] Create `ai/vitest.config.ts`
4. [T004] Create `convex/__tests__/testHelpers.ts`
5. [T005] Create Convex fixtures (users, companies, shipments, GPS logs)
6. [T006] Create AI module fixtures
7. [T007] Configure c8 coverage with 80% thresholds
8. [T009] Configure Husky pre-push hooks
9. [T010] Create `.github/workflows/test.yml`

// turbo
10. Verify:
```bash
npm test
```

---

## Phase 3: Auth & Security Testing (9 tasks) - 2 hours

1. [T011] Test `getUserIdentity` - JWT validation
2. [T012] Test `getCompanyForUser` - Multi-tenancy
3. [T013] Test `requireRole` - RBAC validation
4. [T014] Test `canAccessDriverData`
5. [T015] Test `createAuditLog` - Compliance
6. [T016] Test `requireManager`
7. [T017] Test `requireAdmin`
8. [T018] Test `requireCompanyShipment`
9. [T019] Verify 95%+ auth coverage

// turbo
10. Verify:
```bash
npm run test:coverage -- convex/lib/auth.ts
```

---

## Phase 4: AI Workflow Testing (14 tasks) - 3 hours

### AutoDispatch (T020-T023)
1. Test input validation with Zod schema
2. Test happy path with mocked data
3. Test cost tracking and token logging
4. Test error handling and edge cases

### Fraud Detection (T024-T027)
5. Test input validation
6. Test teleportation detection (GPS impossible speed)
7. Test mock location detection
8. Test VPN detection

### Manager Assistant (T028-T033)
9. Test chat interface
10. Test query types (shipment, driver, fleet)
11. Test predictiveMaintenanceFlow RAG
12. Test Convex tools
13. Test traffic patterns RAG
14. Verify 90%+ AI coverage

// turbo
15. Verify:
```bash
npm run test:coverage -- ai/
```

---

## Phase 5: Core Backend & Hooks (12 tasks) - 4 hours

1. Implement `useOfflinePOD` hook with AsyncStorage sync
2. Implement `useRouteNavigation` hook with ETA calculations
3. Implement `useNotifications` hook with Expo notifications
4. Create `maintenanceGuides.ts` RAG module
5. Create `regulations.ts` RAG module
6. Complete Clerk auth integration in `convexClient.ts`
7. [T034] Test GPS mutations
8. [T035] Test fraud flagging mutations
9. [T036] Test GPS query functions
10. [T037] Verify 90%+ GPS coverage
11. [T038-T041] Test shipment CRUD and queries
12. Verify 85%+ shipment coverage

---

## Phase 6: Quality & Polish (10 tasks) - 2 hours

1. Create `.eslintrc.js` with strict rules
2. Create `.prettierrc` configuration
3. Add React.memo/useMemo optimizations to components
4. Add JSDoc docstrings to exported functions
5. Resolve 18 TODO/FIXME comments
6. [T042] Final coverage analysis - achieve 80%+

// turbo
7. Verify:
```bash
npx eslint . --max-warnings 0
npm run test:coverage
```

---

## Success Criteria

- [ ] Zero TypeScript compilation errors
- [ ] All Vitest configs working
- [ ] 95%+ auth test coverage
- [ ] 90%+ AI workflow coverage
- [ ] 85%+ shipment/GPS coverage
- [ ] 80%+ overall coverage
- [ ] ESLint passes with zero warnings
- [ ] Both apps launch successfully
