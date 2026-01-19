# Codebase Investigation Report: apps/manager

## 1. Backend Configuration Requirements
- **Environment Variables**:
  - `EXPO_PUBLIC_CONVEX_URL`: Used in `src/services/convexClient.tsx`.
  - `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`: Used in `App.tsx`.
- **Hardcoded Values**:
  - `src/services/convexClient.tsx`: Contains a hardcoded fallback URL.
  - `src/hooks/useNotifications.ts`: Hardcoded Expo Push API endpoint.
  - `src/screens/LiveMapScreen.tsx`: Hardcoded `companyId` ('comp_demo123').

## 2. Logic to Move to Backend
- **Push Notifications**:
  - `src/hooks/useNotifications.ts`: `sendPushNotification` calls external API directly. Move to Convex Actions.
- **API Key Management**:
  - `src/screens/SettingsScreen.tsx`: Rotation logic should be server-side.
- **Data Transformation**:
  - `src/screens/LiveMapScreen.tsx`: Heavy transformation logic should be in Convex Queries.

## 3. High Complexity & Large Files (Updated via Brain MCP)
**Missed in initial scan:**
- `src/screens/ShipmentNewScreen.tsx`: **844 lines**, Complexity Score: 47 (Critical).
- `src/screens/SettingsScreen.tsx`: 865 lines, Complexity Score: 41.
- `src/screens/LiveMapScreen.tsx`: 470+ lines, Complexity Score: 22.
- `src/screens/AuditLogViewerScreen.tsx`: 423 lines, Complexity Score: 25.
- `src/components/ExceptionCard.tsx`: 196 lines, Complexity Score: 25.

**Recommendation:**
- Refactor `ShipmentNewScreen` and `SettingsScreen` into smaller sub-components.
- Extract form logic from `ShipmentNewScreen` into a custom hook.