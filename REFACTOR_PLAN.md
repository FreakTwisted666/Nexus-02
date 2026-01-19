# Refactoring Plan: Nexus-02 Validation & Hardening

## 1. Manager App Refactoring (`apps/manager`)

### 1.1 `ShipmentNewScreen.tsx` Refactor (844 lines -> ~300 lines)
**Goal**: Decompose monolithic form logic and UI into smaller, reusable components.

**Changes**:
1.  **Extract Hooks**:
    -   Create `useShipmentForm`: Handle form state (inputs, errors, validation).
    -   Create `useShipmentMutations`: Handle Convex mutations and submission status.
2.  **Extract UI Components**:
    -   `ShipmentCustomerSection`: Customer name, phone.
    -   `ShipmentAddressSection`: Pickup/Delivery address, coordinates, time windows.
    -   `ShipmentPackageSection`: Weight, dimensions, category, value.
    -   `ShipmentOptionsSection`: Signature, fragile, priority, notes.
3.  **Clean up `ShipmentNewScreen`**:
    -   Replace monolithic `return` with composed sections.
    -   Use `react-hook-form` or simpler state management for cleaner validation.

### 1.2 Push Notification Security
**Goal**: Remove client-side API calls.

**Changes**:
1.  **Backend (Convex)**:
    -   Create action `notifications:sendPush`.
    -   Use `expo-server-sdk` (or raw fetch) inside the action.
    -   Secure with `requireManager` or `requireAdmin`.
2.  **Frontend (Manager)**:
    -   Replace `fetch('https://exp.host/...')` in `useNotifications.ts` with `convex.action('notifications:sendPush')`.

## 2. Driver App Refactoring (`apps/driver`)

### 2.1 `RouteScreen.tsx` Refactor (745 lines -> ~250 lines)
**Goal**: Separate map logic, list logic, and state management.

**Changes**:
1.  **Extract Components**:
    -   `RouteHeader`: Status, connectivity indicator, "Start Route" button.
    -   `CurrentStopCard`: Details of the active stop, "Navigate" button.
    -   `UpcomingStopsList`: Scrollable list of future stops.
    -   `TurnByTurnOverlay`: Overlay for turn instructions.
2.  **Extract Hooks**:
    -   `useRouteState`: Manage `route`, `stops`, `currentStopIndex`.
    -   `useNavigationUpdates`: Encapsulate `navigationUpdateIntervalRef`, `etaCalculationRef`, distance/ETA logic.

### 2.2 `PODCaptureScreen.tsx` Refactor (759 lines -> ~300 lines)
**Goal**: Isolate camera, signature, and form logic.

**Changes**:
1.  **Extract Components**:
    -   `DeliveryCamera`: Wrapper around `CameraView` with permission handling and capture/retake UI.
    -   `DeliverySignature`: Wrapper around `SignaturePad` with validation state.
    -   `DeliveryForm`: Inputs for receiver name, notes, condition.
    -   `DeliveryValidationSummary`: Read-only checklist view.
2.  **Extract Hooks**:
    -   `usePODSubmission`: Handle online/offline submission logic (`queuePODForSync`).

### 2.3 Secure Route Calculation (`useRouteNavigation.ts`)
**Goal**: Eliminate client-side API keys.

**Changes**:
1.  **Backend (Convex)**:
    -   Create action `routes:calculate`.
    -   Input: `coordinates[]`.
    -   Logic: Fetch from OpenRouteService using server-side env var `OPENROUTE_API_KEY`.
    -   Return: `distance`, `duration`, `instructions`.
2.  **Frontend (Driver)**:
    -   Update `useRouteNavigation.ts`.
    -   Replace `fetchRoute` (direct fetch) with `convex.action('routes:calculate')`.
    -   Remove `EXPO_PUBLIC_OPENROUTE_API_KEY`.

## 3. Convex Backend Refactoring (`convex`)

### 3.1 `auth.ts` Simplification (~650 lines)
**Goal**: Improve readability and maintainability.

**Changes**:
1.  **Split File**:
    -   `convex/lib/auth/core.ts`: `UserRole`, `AuthenticatedUser`, `getUserIdentity`.
    -   `convex/lib/auth/roles.ts`: `requireRole`, `requireManager`, `requireDriver`.
    -   `convex/lib/auth/permissions.ts`: `canAccessDriverData`, `requireCompanyShipment`.
    -   `convex/lib/auth/helpers.ts`: `isAuthError`, `getAuthErrorCode`.
2.  **Re-export**:
    -   Update `convex/lib/auth.ts` to export from these sub-modules (backward compatibility).

## 4. Execution Sequence

1.  **Security First**: Fix `useRouteNavigation.ts` (Driver) and Push Notifications (Manager).
2.  **Core Refactor**: Split `ShipmentNewScreen` (Manager) and `RouteScreen` (Driver).
3.  **Cleanup**: Split `auth.ts` and refactor `PODCaptureScreen`.
