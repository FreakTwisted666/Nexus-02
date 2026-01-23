# NEXUS Fleet Management - Testing Requirements

## Overview

Complete testing requirements for NEXUS Fleet Management Platform covering unit tests, integration tests, and E2E tests for all modules.

---

## 1. Unit Testing Requirements

### 1.1 Convex Backend (Node.js)

**Location:** `convex/**/__tests__/`

| Module | Test File | Coverage Target | Key Test Cases |
|--------|-----------|----------------|----------------|
| **Queries** | `shipments/queries.test.ts` | 85% | List pending, filter by status, get by driver |
| **Mutations** | `shipments/mutations.test.ts` | 85% | Create, update, delete, assign driver, submit POD |
| **Auth** | `lib/auth.test.ts` | 90% | RBAC enforcement, token validation |
| **GPS Logs** | `gps_logs/queries.test.ts` | 80% | Get latest, get by time range, fraud detection |
| **Cost Tracking** | `cost_tracking/costTracking.test.ts` | 80% | Budget limits, rate limiting, token counting |

**Required Fixtures:**
- `test-fixtures/companies.ts` - Sample company data
- `test-fixtures/drivers.ts` - Sample driver profiles
- `test-fixtures/shipments.ts` - Sample shipment data
- `test-fixtures/routes.ts` - Sample route data

### 1.2 AI Flows (Genkit)

**Location:** `ai/flows/__tests__/`

| Flow | Test File | Coverage Target | Key Test Cases |
|------|-----------|----------------|----------------|
| **Auto-Dispatch** | `autoDispatch.test.ts` | 80% | Route optimization, driver ranking, edge cases |
| **Fraud Detection** | `fraudDetection.test.ts` | 85% | Teleportation, mock location, VPN detection |
| **Manager Assistant** | `managerAssistant.test.ts` | 75% | Query handling, context management |
| **Predictive Maintenance** | `predictiveMaintenance.test.ts` | 70% | RAG queries, recommendations |

### 1.3 Driver App (React Native)

**Location:** `apps/driver/src/__tests__/`

| Component | Test File | Coverage Target | Key Test Cases |
|-----------|-----------|----------------|----------------|
| **Route Screen** | `RouteScreen.test.tsx` | 80% | Navigation, turn-by-turn, ETA updates |
| **POD Capture** | `PODCaptureScreen.test.tsx` | 85% | Photo capture, signature, geofence validation |
| **GPS Tracking** | `useGPSTracking.test.ts` | 75% | Location updates, background mode, error handling |
| **Offline Mode** | `OfflineEdgeCases.test.tsx` | 70% | Queue sync, AsyncStorage, reconnection |
| **Geofence Warning** | `GeofenceWarning.test.tsx` | 80% | Distance display, warning thresholds |

### 1.4 Manager App (React Native)

**Location:** `apps/manager/src/__tests__/`

| Component | Test File | Coverage Target | Key Test Cases |
|-----------|-----------|----------------|----------------|
| **Live Map** | `LiveMapScreen.test.tsx` | 75% | Driver pins, route overlay, tap interactions |
| **Shipment List** | `ShipmentListScreen.test.tsx` | 75% | Filtering, search, drag-to-assign |
| **AI Command** | `AICommandScreen.test.tsx` | 70% | Chat interface, streaming, quick actions |
| **Driver Assignment** | `DriverAssignmentModal.test.tsx` | 80% | Driver list, selection, confirmation |

---

## 2. Integration Testing Requirements

### 2.1 Backend Integration

| Scenario | Test File | Key Assertions |
|----------|-----------|----------------|
| **Shipment Lifecycle** | `shipments/workflow.test.ts` | Create → Assign → In Transit → POD → Delivered |
| **Driver Assignment** | `shipments/assignment.test.ts` | Auto-dispatch, manual assign, reassign |
| **GPS Fraud Detection** | `gps_logs/fraudMutations.test.ts` | Teleportation flag, VPN flag, exceptions created |
| **AI Workflow** | `ai/integration.test.ts` | Auto-dispatch calls Convex, updates shipment |

### 2.2 Frontend Integration

| Scenario | Test File | Key Assertions |
|----------|-----------|----------------|
| **Auth Flow** | `auth/SignInFlow.test.tsx` | Clerk → Convex token → Dashboard |
| **POD Workflow** | `driver/integration/delivery-workflow.test.tsx` | Route → Navigate → POD capture → Submit |
| **Live Map Updates** | `manager/integration/LiveMapUpdates.test.tsx` | GPS poll → Pin update → Tap to view |

---

## 3. End-to-End Testing Requirements (Detox)

### 3.1 Driver App E2E

| Test Case | Description | Success Criteria |
|-----------|-------------|------------------|
| **Complete Delivery** | Start route → Navigate → Capture POD | Shipment status = delivered |
| **Geofence Warning** | Start route >100m away → See warning | Warning displayed, can proceed |
| **Offline POD** | Airplane mode → Capture POD → Reconnect | POD synced when online |

### 3.2 Manager App E2E

| Test Case | Description | Success Criteria |
|-----------|-------------|------------------|
| **Assign Driver** | Shipment list → Long press → Select driver | Assignment mutation called |
| **Auto-Dispatch** | AI Command → "Auto-assign" | Recommendations displayed |
| **Live Map** | Open Live Map → See drivers | Driver pins visible |

---

## 4. Manual Testing Checklist

### 4.1 Driver App

| Feature | Test Steps | Expected Result |
|---------|-----------|----------------|
| **Sign In** | Open app → Enter credentials | Dashboard shown |
| **View Route** | Tap active route | Turn-by-turn directions shown |
| **Start Navigation** | Tap "Start Route" | Navigation begins, GPS tracking active |
| **POD Capture** | Tap "Capture POD" | Camera opens, geofence checked |
| **Geofence Warning** | Start route >100m away | Warning "100m away" shown |
| **Offline Mode** | Enable airplane → Capture POD | "Queued for sync" indicator |
| **Submit POD** | Take photo → Sign → Submit | Success message, status updated |

### 4.2 Manager App

| Feature | Test Steps | Expected Result |
|---------|-----------|----------------|
| **Sign In** | Open app → Enter credentials | Dashboard shown |
| **View Live Map** | Tap "Live Map" | Map with driver pins shown |
| **View Driver Details** | Tap driver pin | Driver card with details shown |
| **AI Command** | Tap "AI Command" | Chat interface shown |
| **Auto-Assign** | "Auto-assign shipments" | AI recommendations shown |
| **Assign Driver** | Long press shipment → Select driver | Confirmation, shipment assigned |
| **View Shipments** | Tap "Shipments" | List with filters shown |
| **Create Shipment** | Tap "+" → Fill form | New shipment created |

### 4.3 Convex Backend

| Feature | Test Steps | Expected Result |
|---------|-----------|----------------|
| **Auto-Dispatch** | Trigger flow | Drivers assigned optimally |
| **Fraud Detection** | GPS teleport (simulate) | Exception created |
| **Cost Tracking** | Check after AI calls | Tokens/cost tracked |
| **RAG Query** | Traffic pattern query | Relevant docs returned |

---

## 5. Test Infrastructure

### 5.1 Fixed Issues (2025-01-20)

1. **TSX Transformation** - Added `.tsx`/`.ts` handling in `setup.ts` for React Native packages
2. **Pirates Hook** - Extended to transform `@testing-library/react-native` TSX files
3. **Host Component Names** - Configured in RTL setup
4. **Vitest Hanging** - Changed pool from `threads` to `forks` with `singleFork: true`
5. **Timeout Issues** - Increased `testTimeout` and `hookTimeout` from 10s to 30s
6. **Undefined Mock Variables** - Fixed `mockAsyncStorage` and `mockLocation` in test files
7. **Smoke Tests** - Added `test-smoke.test.ts` to both apps for infrastructure validation

### 5.2 Configuration Changes

**vitest.config.ts (both apps):**
```typescript
pool: 'forks',  // Changed from 'threads'
poolOptions: {
  forks: {
    singleFork: true,  // Changed from threads.singleThread
  },
},
testTimeout: 30000,  // Increased from 10000
hookTimeout: 30000,  // Increased from 10000
```

### 5.3 Known Issues

| Issue | Status | Workaround |
|-------|--------|------------|
| Vitest hangs on RN tests | ✅ Fixed | Use forks pool instead of threads |
| @testing-library/react-native TSX | ✅ Fixed | Host components configured |
| GPSEdgeCases uses non-standard elements | Known | Uses `<test-id>` instead of React elements |

### 5.4 Run Commands

```bash
# Smoke tests (verify infrastructure works)
cd apps/driver && npm test -- test-smoke.test.ts
cd apps/manager && npm test -- test-smoke.test.ts

# Unit tests (all)
cd apps/driver && npm test
cd apps/manager && npm test

# Coverage
cd apps/driver && npm run test:coverage
cd apps/manager && npm run test:coverage

# E2E tests (Detox)
cd apps/manager && npm run test:e2e
cd apps/driver && npm run test:e2e
```

---

## 6. Priority Test Matrix

| Priority | Module | Test Type | Status |
|----------|--------|-----------|--------|
| **P0** | Auth | Integration | ⚠️ Manual only |
| **P0** | POD Capture | E2E | ⚠️ Manual only |
| **P0** | Driver Assignment | Integration | ⚠️ Manual only |
| **P1** | Auto-Dispatch | Unit | ✅ Infrastructure ready |
| **P1** | Fraud Detection | Unit | ✅ Infrastructure ready |
| **P2** | Live Map | E2E | ⚠️ Manual only |
| **P2** | AI Assistant | Unit | ✅ Infrastructure ready |
| **P3** | Predictive Maintenance | Unit | ✅ Infrastructure ready |

---

## 7. Next Steps

1. **Run Smoke Tests** - Verify infrastructure with `npm test -- test-smoke.test.ts`
2. **Implement Core Unit Tests** - Focus on Auto-Dispatch and Fraud Detection flows
3. **Set Up Detox** - Configure E2E testing environment
4. **Run Manual Tests** - Execute checklist above
5. **Achieve 80% Coverage** - Implement tests to meet coverage targets
