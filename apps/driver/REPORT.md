# Codebase Investigation Report: apps/driver

## 1. Backend Configuration Requirements
- **Environment Variables**:
  - `EXPO_PUBLIC_CONVEX_URL`: Used in `src/services/convexClient.ts` (Hardcoded fallback present).
  - `EXPO_PUBLIC_OPENROUTE_API_KEY`: Used in `src/hooks/useRouteNavigation.ts`.
  - `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`: Used in `App.tsx`.
- **Hardcoded Values**:
  - `src/services/convexClient.ts`: Hardcoded fallback URL `https://stoic-mammal-123.convex.cloud`.
  - `src/hooks/useRouteNavigation.ts`: Hardcoded `OPENROUTE_BASE_URL`.

## 2. Logic to Move to Backend
- **Route Calculation**:
  - `src/hooks/useRouteNavigation.ts`: `fetchRoute` calls OpenRouteService directly. **Critical Security Risk**: Exposes API Key. Move to Convex Action.
- **Shipment Transitions**:
  - `src/hooks/useRouteNavigation.ts`: `markWaypointArrived` relies solely on client-side GPS. Backend should validate GPS logs to prevent spoofing.

## 3. High Complexity & Large Files (Updated via Brain MCP)
**CRITICAL MISSES in initial scan:**
- `src/screens/PODCaptureScreen.tsx`: **759 lines**, Complexity Score: 27.
- `src/screens/RouteScreen.tsx`: **745 lines**, Complexity Score: 37.

**Other Complex Files:**
- `src/hooks/useRouteNavigation.ts`: Complexity Score: 22.
- `src/hooks/useOfflinePOD.ts`: Complexity Score: 19.
- `src/hooks/useGPSTracking.ts`: Complexity Score: 18.

**Recommendation:**
- `RouteScreen` and `PODCaptureScreen` are too large and should be refactored.
- `useRouteNavigation` complexity reinforces the need to move logic to the backend.