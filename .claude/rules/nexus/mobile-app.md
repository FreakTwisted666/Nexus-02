---
paths:
  - "apps/**/*.tsx"
  - "apps/**/*.ts"
---

# NEXUS Mobile App Rules

## App Structure

NEXUS is a **single mobile application** (`apps/nexus/`) that adapts its UI based on the authenticated user's role.

### Directory Structure

```
apps/nexus/
├── App.tsx                      # Single entry point
├── src/
│   ├── navigation/
│   │   ├── AppNavigator.tsx     # Role-based router (KEY FILE)
│   │   ├── ManagerStack.tsx     # Admin/Manager screens
│   │   ├── DriverStack.tsx      # Driver screens
│   │   └── AuthStack.tsx        # Shared auth (SignIn, SignUp)
│   ├── screens/
│   │   ├── auth/                # Shared auth screens
│   │   ├── manager/             # 8 manager-only screens
│   │   ├── driver/              # 4 driver-only screens
│   │   └── shared/              # Shared across roles
│   ├── hooks/
│   │   └── useUserRole.ts       # Fetch user role from Convex
│   └── components/              # Shared UI components
```

## Role-Based Navigation Flow

```
User signs in → Clerk authenticates → users.getProfile() → role lookup
                                                              │
                ┌─────────────────────────────────────────────┤
                │                                             │
                ▼                                             ▼
        role ∈ {admin, manager}                      role = driver
                │                                             │
                ▼                                             ▼
        ManagerStack (8 screens)                   DriverStack (4 screens)
        - Dashboard                                  - Route
        - Live Map                                   - Checklist
        - Exception Center                           - History
        - AI Assistant                               - POD Capture
        - Shipments
        - Settings
        - Audit Logs
```

## Manager/Admin Screens

| Screen | File | Purpose |
|--------|------|---------|
| Dashboard | `DashboardScreen.tsx` | KPI overview, active routes summary |
| Live Map | `LiveMapScreen.tsx` | Real-time driver tracking map |
| Exception Center | `ExceptionCenterScreen.tsx` | Fraud alerts, failed deliveries inbox |
| AI Assistant | `AICommandScreen.tsx` | Conversational assistant interface |
| Shipments | `ShipmentListScreen.tsx` | CRUD shipments, drag-and-drop assignment |
| New Shipment | `ShipmentNewScreen.tsx` | Create new shipments |
| Settings | `SettingsScreen.tsx` | AI model config, notifications |
| Audit Logs | `AuditLogViewerScreen.tsx` | Audit log viewer with CSV export |

## Driver Screens

| Screen | File | Purpose |
|--------|------|---------|
| Route | `RouteScreen.tsx` | Turn-by-turn navigation & Route overview |
| Checklist | `ChecklistScreen.tsx` | Pre-route vehicle inspection |
| History | `HistoryScreen.tsx` | Completed deliveries list |
| POD Capture | `PODCaptureScreen.tsx` | Photo + signature capture with geofence check |

## Shared Components

| Component | Purpose |
|-----------|---------|
| **DriverPin** | Animated map marker with status/bearing |
| **AIRecommendationCard** | UI for dispatch suggestions with reasoning |
| **ExceptionCard** | Alert item with severity badge |
| **ChatMessage** | Assistant conversation bubble (Streaming) |
| **ShipmentCard** | Swipeable shipment list item |
| **DeliveryCard** | Next stop summary (Customer info, package details) |
| **PhotoCapture** | Camera interface with geofence validation overlay |
| **SignaturePad** | Canvas for customer signature |
| **GeofenceWarning** | Geofence violation warning component |

## Role-Specific Hooks

| Hook | Purpose |
|------|---------|
| **useUserRole** | Fetch user role from Convex users table |
| **useConvexQuery** | Reactive subscriptions (Live Data) |
| **useAIWorkflow** | Wrapper for calling Convex Actions (Genkit) |
| **useNotifications** | Push notification handler |
| **useGPSTracking** | Background location updates & telemetry (Driver) |
| **useFraudDetection** | VPN/mock location checks (Driver) |
| **useOfflinePOD** | Queue POD data in AsyncStorage for sync (Driver) |
| **useRouteNavigation** | Turn-by-turn directions logic (Driver) |

## Feature Access by Role

| Feature | Manager/Admin | Driver |
|---------|---------------|--------|
| Dashboard | KPI overview, active routes | - |
| Live Map | Real-time driver tracking | - |
| Exception Center | Fraud alerts, resolution | View own exceptions |
| AI Assistant | Chat interface, auto-dispatch | - |
| Shipments | CRUD, assign to drivers | View assigned shipments |
| Route Navigation | - | Turn-by-turn directions |
| POD Capture | - | Photo + signature capture |
| GPS Tracking | View all driver locations | Submit own location |
| Settings | AI config, company settings | - |

## Coding Standards for Mobile App

### TypeScript Strict Mode
- **REQUIRED**: `const`/`let`, explicit return types
- **FORBIDDEN**: `var`, `any`, `@ts-ignore`
- **INTERFACES**: Prefer interfaces over types for object shapes

### Component Guidelines
- Functional components only
- Use React Navigation 7.x for navigation
- NativeWind 4.x for styling (Tailwind classes)
- Clerk Expo for authentication

### Error Handling
- Always handle errors comprehensively with try-catch
- Validate user input with Zod schemas
- Never mutate state directly

### Offline Support (Driver App)
Drivers operate in areas with intermittent 3G/4G:

```typescript
// Cache route data at route start
const routeData = await ctx.runQuery('routes:get', { routeId });
await AsyncStorage.setItem('cached-route', JSON.stringify(routeData));

// Queue POD for sync when offline
const pod = { photo, signature, location, timestamp };
const queued = await AsyncStorage.getItem('pending-pods') || '[]';
await AsyncStorage.setItem('pending-pods', JSON.stringify([...queued, pod]));

// Background sync every 60 seconds
setInterval(async () => {
  if (isConnected) {
    const pending = await AsyncStorage.getItem('pending-pods');
    if (pending) await syncPODs(JSON.parse(pending));
  }
}, 60000);
```
