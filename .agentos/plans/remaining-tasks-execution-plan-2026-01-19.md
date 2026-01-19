# Orchestration Plan: Remaining Tasks Execution
**Created:** 2026-01-19
**Previous Session:** 40 tasks completed (68→40 pending)
**Current Target:** Complete remaining 40 pending tasks
**Branch:** `backup/before-quality-fixes`

---

## Executive Summary

Continue orchestration from 79% completion rate. Target: 100% completion of all 189 tasks.

**Pending Tasks:** 40
- Critical: 11 (Auth tests, Fraud tests, AI tests, Code quality)
- High: 20 (GPS/Shipment tests, File splitting, CI/CD)
- Normal: 8 (Coverage, Optimization, Documentation)
- Low: 1 (Deferred)

---

## Task Categorization

### Category A: Critical Testing (11 tasks)
**Impact:** Security and core functionality validation
**Estimated Time:** 2-3 hours

| Sprint | Tasks | Focus |
|--------|-------|-------|
| Sprint 2 | T018, T019 | Auth testing (requireCompanyShipment, coverage) |
| Sprint 3 | T025-T027 | Fraud detection (teleportation, mock location, VPN) |
| Sprint 4 | T028-T033 | AI flows (manager assistant, predictive maintenance, tools) |

### Category B: Code Quality (8 tasks)
**Impact:** Maintainability, security, performance
**Estimated Time:** 2-3 hours

| Task | Description | Priority |
|------|-------------|----------|
| mkiqh4rzyxv | Fix schema v.any() security issues | Critical |
| mkiqha3jmkw | Eliminate any types in auth.ts | Critical |
| mkiqhau2qxd | Complete Clerk auth integration | Critical |
| mkiqh6dltgk | Split trafficPatterns.ts (1,188 lines) | Critical |
| mkiqh736zeu | Split admin.ts (1,085 lines) | High |
| mkiqh7u19pl | Split ShipmentNewScreen.tsx (1,013 lines) | High |
| mkiqh8j8tyo | Split AuditLogViewerScreen.tsx (992 lines) | High |
| mkiqh9a6ngi | Split useGPSTracking.ts (688 lines) | High |

### Category C: GPS & Shipment Tests (8 tasks)
**Impact:** Core logistics functionality
**Estimated Time:** 1-2 hours

| Sprint | Tasks | Focus |
|--------|-------|-------|
| Sprint 5 | T034-T037 | GPS mutations, queries, coverage |
| Sprint 6 | T038-T041 | Shipment CRUD, queries, coverage |

### Category D: CI/CD & Documentation (7 tasks)
**Impact:** Developer experience and project documentation
**Estimated Time:** 1-2 hours

| Task | Description | Priority |
|------|-------------|----------|
| mkk9xe1yir0 | Multi-agent delegation orchestration | High |
| mkk9xfmjl16 | Gemini CLI: UI polish | High |
| mkk9xgz1xcq | Codex MCP: CI/CD workflows | High |
| mkk9xnuikqo | Type safety review | Normal |
| mkk9xp5ya71 | API documentation generation | Normal |
| mkiqhlzprh0 | React performance optimization | Normal |
| mkiqhnzzbh0 | Resolve TODO/FIXME comments | Normal |

### Category E: Final Coverage (2 tasks)
**Impact:** Test coverage metrics

| Task | Description | Priority |
|------|-------------|----------|
| T042 | Full coverage analysis (80%+ target) | Normal |
| mkiqdla66w1 | Split 22 files >500 lines | Critical |

### Category F: Infrastructure (2 tasks)
**Impact:** Production deployment readiness

| Task | Description | Priority |
|------|-------------|----------|
| mkiv1rtp27u | expo-location plugin fix | Normal |
| mkk4g4m2yct | Phase 2 test suite (deferred) | Low |

---

## Execution Strategy

### Phase 1: Critical Testing (Parallel Execution)
**Agent:** Testing specialist agents
**Approach:** Launch 3 parallel agents

```
Agent 1: Auth Testing (T018, T019)
  → Test requireCompanyShipment function
  → Verify 95%+ auth coverage

Agent 2: Fraud Detection Testing (T025-T027)
  → Test teleportation detection
  → Test mock location detection
  → Test VPN detection

Agent 3: AI Flow Testing (T028-T033)
  → Test managerAssistantFlow
  → Test predictiveMaintenanceFlow
  → Test AI tools
  → Verify coverage
```

### Phase 2: Code Quality (Sequential)
**Agent:** Code quality specialist
**Approach:** Type safety and file splitting

```
Task 1: Fix schema v.any() security issues
  → Replace with proper Zod validators
  → Verify no regression

Task 2: Eliminate any types in auth.ts
  → Create AuthContext interface
  → Create MutationContext interface
  → Verify all types explicit

Task 3: Complete Clerk auth integration
  → Implement getToken({ template: "convex" })
  → Remove TODOs
  → Add retry logic

Task 4-7: Split large files
  → trafficPatterns.ts → analysis/prediction/optimization
  → admin.ts → companies/users/analytics
  → ShipmentNewScreen.tsx → extract components
  → AuditLogViewerScreen.tsx → extract components
  → useGPSTracking.ts → extract services
```

### Phase 3: GPS & Shipment Testing (Parallel)
**Agent:** Testing specialist
**Approach:** Core logistics validation

```
Agent 1: GPS Testing (T034-T037)
  → Test logGPSPoint, batchLogGPSPoints
  → Test markMockLocation, markVPNDetected
  → Test getLatestGPSPoint, getGPSByTimeRange, getRouteHistory
  → Verify 90%+ coverage

Agent 2: Shipment Testing (T038-T041)
  → Test createShipment, updateStatus
  → Test assignDriver, submitPOD
  → Test listPendingShipments, getShipmentsByDriver, getShipmentById
  → Verify 85%+ coverage
```

### Phase 4: CI/CD & Documentation (Parallel)
**Agent:** Multi-agent delegation

```
Agent 1: Gemini CLI (mkk9xfmjl16)
  → Polish UI components
  → Consistent NativeWind styling

Agent 2: Codex MCP (mkk9xgz1xcq)
  → Review CI/CD workflows
  → Enhance if needed

Agent 3: Claude Code (mkk9xnuikqo, mkk9xp5ya71)
  → Type safety review
  → API documentation
```

### Phase 5: Final Tasks (Sequential)
```
Task 1: React performance optimization (mkiqhlzprh0)
  → Add React.memo, useMemo, useCallback

Task 2: Resolve TODO/FIXME (mkiqhnzzbh0)
  → Address high-priority comments

Task 3: Full coverage analysis (T042)
  → Generate coverage report
  → Fill gaps to 80%+

Task 4: expo-location plugin (mkiv1rtp27u)
  → Verify SDK 54 compatibility
  → Add plugin back to app.json
```

---

## Definition of Done

### Testing Tasks
- [ ] All tests pass (`npm test`)
- [ ] Coverage targets met (90% auth, 90% GPS, 85% shipments, 90% AI flows, 85% tools)
- [ ] No test timeouts or flaky tests

### Code Quality Tasks
- [ ] Zero `any` types in convex/lib/auth.ts
- [ ] All `v.any()` in schema replaced or justified
- [ ] All files >500 lines split into <400 line modules
- [ ] Clerk auth fully integrated (no TODOs)

### CI/CD & Documentation
- [ ] CI workflows enhanced and tested
- [ ] API documentation generated
- [ ] Type safety review complete
- [ ] UI polish complete

### Final
- [ ] 80%+ overall coverage
- [ ] All 40 tasks marked complete
- [ ] Zero pending critical tasks
- [ ] Final report generated

---

## Risk Mitigation

### Risk 1: Test Infrastructure Issues
**Mitigation:** Verify vitest configs and test helpers before launching test agents

### Risk 2: Type Safety Regression
**Mitigation:** Run `tsc --noEmit` after each code quality task

### Risk 3: File Breaking Changes
**Mitigation:** Verify imports and exports after each file split

---

## Success Metrics

| Metric | Current | Target |
|--------|---------|--------|
| Completed Tasks | 149 | 189 |
| Completion Rate | 79% | 100% |
| Critical Tasks | 11 pending | 0 |
| TypeScript Errors | 0 | 0 |
| Test Coverage | TBD | 80%+ |

---

**Orchestrator:** Master Orchestrator (ULTRATHINK Mode)
**Next Action:** Launch Phase 1 agents (Critical Testing)
**Estimated Duration:** 6-8 hours total
**Brain MCP:** Ready for task sync
