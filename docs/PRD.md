# NEXUS Fleet Management - Task PRD

> AI-native, mobile-first fleet management platform for last-mile logistics.
>
> **Architecture Note:** NEXUS is now a **single mobile application** (`apps/nexus/`) with role-based UI.
> Users see different screens based on their role (admin/manager → ManagerStack, driver → DriverStack).
> The legacy `apps/manager` and `apps/driver` directories are retained for reference only.

## Tasks

### Sprint 1: Testing Infrastructure (Critical)
- [ ] [T001] Set up Vitest configuration for root package - Create vitest.config.ts with coverage settings
- [ ] [T002] Set up Vitest configuration for Convex - Create convex/vitest.config.ts
- [ ] [T003] Set up Vitest configuration for AI module - Create ai/vitest.config.ts
- [ ] [T004] Create test utilities and helpers - convex/__tests__/testHelpers.ts
- [ ] [T005] Create test fixtures for Convex - fixtures for users, companies, shipments, GPS logs
- [ ] [T006] Create test fixtures for AI module - fixtures for AI workflows
- [ ] [T007] Set up coverage reporting - Configure c8 coverage with 80% thresholds
- [ ] [T008] Configure pre-commit hooks - Husky pre-commit for testing

### Sprint 2: Unit Tests (High Priority)
- [ ] [T009] Shipments mutations unit tests - convex/shipments/__tests__/mutations.test.ts
- [ ] [T010] Shipments queries unit tests - convex/shipments/__tests__/queries.test.ts
- [ ] [T011] GPS logs mutations unit tests - convex/gps_logs/__tests__/mutations.test.ts
- [ ] [T012] GPS logs queries unit tests - convex/gps_logs/__tests__/queries.test.ts
- [ ] [T013] Cost tracking mutations unit tests - convex/cost_tracking/__tests__/mutations.test.ts
- [ ] [T014] Cost tracking queries unit tests - convex/cost_tracking/__tests__/queries.test.ts
- [ ] [T015] Exceptions mutations unit tests - convex/exceptions/__tests__/mutations.test.ts
- [ ] [T016] Exceptions queries unit tests - convex/exceptions/__tests__/queries.test.ts
- [ ] [T017] Auto-dispatch flow unit tests - ai/flows/__tests__/autoDispatch.test.ts
- [ ] [T018] Fraud detection flow unit tests - ai/flows/__tests__/fraudDetection.test.ts
- [ ] [T019] Document Q&A flow unit tests - ai/flows/__tests__/documentQA.test.ts
- [ ] [T020] Route optimization flow unit tests - ai/flows/__tests__/routeOptimization.test.ts

### Sprint 3: Integration Tests (High Priority)
- [ ] [T021] Shipment lifecycle integration test - Full create → assign → pickup → deliver flow
- [ ] [T022] GPS tracking integration test - Location updates with fraud detection
- [ ] [T023] Auto-dispatch integration test - End-to-end AI dispatch with Convex
- [ ] [T024] Cost tracking integration test - Full usage → aggregation → budget alerting flow
- [ ] [T025] Exception handling integration test - Detection → escalation → resolution flow

### Sprint 4: E2E & Performance Tests
- [ ] [T026] NEXUS App Manager Role E2E - Dashboard viewing and shipment management
- [ ] [T027] NEXUS App Driver Role E2E - Route navigation and delivery completion
- [ ] [T028] Cross-role E2E - Manager assigns → Driver completes → Manager verifies
- [ ] [T029] AI response time benchmark - Measure auto-dispatch latency (<3s target)
- [ ] [T030] Load test - Simulate 100 concurrent driver GPS updates

### Mobile Components (Normal Priority)
- [ ] Create NavigationMap component - apps/nexus/src/components/NavigationMap.tsx for offline-capable map rendering
- [ ] Create DeliveryCard component - apps/nexus/src/components/DeliveryCard.tsx for next stop summary
- [ ] Create ShipmentCard component - apps/nexus/src/components/ShipmentCard.tsx for swipeable shipment items
- [ ] Create ExceptionCard component - apps/nexus/src/components/ExceptionCard.tsx for alert items with severity badges
- [ ] Create PhotoCapture component - apps/nexus/src/components/PhotoCapture.tsx for camera interface
- [ ] Implement useOfflineQueue hook - apps/nexus/src/hooks/useOfflineQueue.ts for offline action queuing
