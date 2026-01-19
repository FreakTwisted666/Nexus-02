# NEXUS Driver App - Technical Specification

## 1. Overview & Vision
NEXUS is an AI-native, mobile-first fleet management platform. The **Driver App** is an offline-first mobile application designed for field operators in the Philippines. It focuses on reliable navigation, proof of delivery, and ensuring operational compliance through real-time telemetry, even in areas with intermittent connectivity.

### Core Pillars
*   **Total Mobility:** Offline-first design for rural connectivity challenges. Sub-2-second data synchronization on 3G networks.
*   **Proactive Fraud Prevention:** Real-time GPS verification to prevent location spoofing.
*   **Operational Speed:** Rapid route updates and instant POD uploads.

---

## 2. User Persona: Driver (Field Operator)
*   **Profile:** Operates basic Android devices, works in intermittent coverage areas, completes 15-30 deliveries/shift.
*   **Critical Needs:** Offline navigation, quick proof-of-delivery capture, protection against false fraud flags.

### Critical User Stories
| User Story | Technical Requirement | Acceptance Criteria |
|-----------|-----------------------|---------------------|
| "I need turn-by-turn navigation that works offline" | Offline map caching | Navigation continues without signal for 2+ hours |
| "I want to capture proof of delivery even without internet" | Offline Queue (AsyncStorage + Sync) | Photos uploaded within 60 seconds of regaining signal |
| "The app should prevent me from starting my route if my GPS is being spoofed" | Fraud Detection Hooks | Mock location detected 100% of the time in tests |

---

## 3. App Architecture
**Stack:** React Native (Expo) + NativeWind + Convex (Backend)

```
apps/driver/
├── Screens/
│   ├── RouteScreen.tsx              // Turn-by-turn navigation & Route overview
│   ├── PODCaptureScreen.tsx         // Photo + signature capture with geofence check
│   ├── ChecklistScreen.tsx          // Pre-route vehicle inspection
│   └── HistoryScreen.tsx            // Completed deliveries list
│
├── Components/
│   ├── NavigationMap.tsx            // Offline-capable map component
│   ├── DeliveryCard.tsx             // Next stop summary (Customer info, package details)
│   ├── PhotoCapture.tsx             // Camera interface with geofence validation overlay
│   └── SignaturePad.tsx             // Canvas for customer signature
│
├── Hooks/
│   ├── useGPSTracking.ts            // Background location updates & telemetry
│   ├── useFraudDetection.ts         // VPN/mock location checks
│   ├── useOfflinePOD.ts             // Queue POD data in AsyncStorage for sync
│   └── useRouteNavigation.ts        // Turn-by-turn directions logic
│
└── Services/
    ├── gpsService.ts                // Foreground + background location handling
    ├── vpnDetector.ts               // VPN/proxy detection logic
    └── offlineStorage.ts            // AsyncStorage wrapper for POD queue
```

### Key Features
1.  **Route Navigation:**
    *   Turn-by-turn directions.
    *   "Next Stop" card with customer details.
    *   "Mark as Delivered" trigger.

2.  **Proof of Delivery (POD) Capture:**
    *   Camera with geofence validation (Warning if >100m from target).
    *   Signature pad.
    *   Offline queuing mechanism.

3.  **Fraud Prevention (Client-Side):**
    *   **VPN Detection:** Blocks route start if detected.
    *   **Mock Location:** Periodic checks (every 30s).
    *   **Action:** Pauses route and alerts manager if fraud is detected.

4.  **Offline Mode:**
    *   Route data cached at start.
    *   Background sync attempts every 60s.
    *   "Pending Sync" badge for queued items.

---

## 4. Data Model Context (Relevant Schemas)

### Drivers Table (`drivers`)
*   **Read:** Own status, profile.
*   **Write:** `currentLocation` (via GPS logs/telemetry), `status` (active/offline).

### Shipments (`shipments`)
*   **Read:** Delivery details, address, customer info, priority.
*   **Write:** `status` (delivered/failed), `podId` (photo), `podSignature`, `podLocation`.

### Routes (`routes`)
*   **Read:** Assigned route, `optimizedOrder` (sequence of stops).
*   **Write:** `actualRoute` (breadcrumb trail), `startTime`, `endTime`.

### GPS Logs (`gps_logs`)
*   **Write:** High-frequency telemetry: `coordinates`, `accuracy`, `speed`, `isMockLocation`, `isVPNDetected`.

---

## 5. Security & Auth
*   **Authentication:** Clerk (Mobile UI).
*   **Role:** `driver`.
*   **Restrictions:** Cannot access Company settings, AI configuration, or other drivers' data.
