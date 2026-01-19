# NEXUS Manager App - Technical Specification

## 1. Overview & Vision
NEXUS is an AI-native, mobile-first fleet management platform. The **Manager App** is the command center for fleet operations, enabling managers to oversee drivers, handle exceptions, and leverage AI for dispatch and fraud prevention in real-time.

### Core Pillars
*   **AI-Native Architecture:** Decision support via Genkit (Auto-dispatch, Fraud analysis).
*   **Production Observability:** Real-time visibility into fleet status and AI reasoning.
*   **Proactive Fraud Prevention:** AI-powered anomaly detection alerts.

---

## 2. User Persona: Fleet Manager
*   **Profile:** Oversees 10-50 drivers, mobile-first user, operational focus.
*   **Critical Needs:** Instant alerts on deviations, AI assistance for dispatching, fraud verification.

### Critical User Stories
| User Story | AI/Genkit Integration | Acceptance Criteria |
|-----------|-----------------------|---------------------|
| "I want instant alerts when a driver goes off-route" | Anomaly detection flow triggers push | Alert received <30s of deviation |
| "I need to assign new orders while mobile" | Auto-dispatch flow with real-time data | 3 AI-ranked recommendations in <3s |
| "I want to ask 'Which drivers are behind schedule?'" | Conversational assistant (RAG/Tools) | Natural language response with data |
| "Verify delivery photos aren't faked" | Vision model + Geofence check | Suspicious photos flagged immediately |

---

## 3. App Architecture
**Stack:** React Native (Expo) + NativeWind + Convex (Backend) + Genkit (AI)

```
apps/manager/
├── Screens/
│   ├── DashboardScreen.tsx          // KPI overview, active routes summary
│   ├── LiveMapScreen.tsx            // Real-time driver tracking map
│   ├── ExceptionCenterScreen.tsx    // Fraud alerts, failed deliveries inbox
│   ├── AICommandScreen.tsx          // Conversational assistant interface
│   ├── ShipmentListScreen.tsx       // CRUD shipments, drag-and-drop assignment
│   └── SettingsScreen.tsx           // Admin: AI Config, API Keys, Cost Monitoring, Notifications
│
├── Components/
│   ├── DriverPin.tsx                // Animated map marker with status/bearing
│   ├── AIRecommendationCard.tsx     // UI for dispatch suggestions with reasoning
│   ├── ExceptionCard.tsx            // Alert item with severity badge
│   ├── ChatMessage.tsx              // Assistant conversation bubble (Streaming)
│   └── ShipmentCard.tsx             // Swipeable shipment list item
│
├── Hooks/
│   ├── useConvexQuery.ts            // Reactive subscriptions (Live Data)
│   ├── useAIWorkflow.ts             // Wrapper for calling Convex Actions (Genkit)
│   ├── useNotifications.ts          // Push notification handler
│   └── useOfflineQueue.ts           // Sync handling (if needed)
│
└── Services/
    ├── convexClient.ts              // Client initialization
    ├── authService.ts               // Clerk integration
    └── mapService.ts                // Mapbox/Google Maps wrapper
```

### Key Features
1.  **Live Operations Map:**
    *   Real-time driver pins (`drivers:listActive`).
    *   "Pulse" animation for movement.
    *   Driver details bottom sheet (Call/Message/Route View).
    *   Planned vs. Actual route overlay.

2.  **AI Command Center:**
    *   Chat interface (`managerAssistantFlow`).
    *   Streaming responses.
    *   Quick actions: "Auto-assign orders", "Analyze performance".
    *   Voice input support.

3.  **Exception Center:**
    *   Inbox-style feed for alerts (Fraud, Geofence, Delays).
    *   Severity coding (Critical/High/Medium).
    *   Escalation workflows.

4.  **Shipment Management:**
    *   Search/Filter lists.
    *   **Auto-Dispatch:** "AI Suggest" button triggers ranking algorithm.
    *   Manual drag-and-drop assignment.

5.  **Administrative & AI Management:**
    *   **Model Configuration:** Swap between Gemini 2.0, GPT-4o-mini, etc.
    *   **API Key Management:** Secure entry for Google AI and Clerk keys.
    *   **Observability:** Real-time token usage and USD cost tracking.
    *   **Audit Logs:** View immutable records of AI and manager actions.

---

## 4. Data Model Context (Relevant Schemas)

### Core Entities
*   **Companies:** AI Config, Subscription tier.
*   **Vehicles:** Capacity, Status, Maintenance schedules.
*   **Drivers:** Profile, Current Location, Performance Metrics.

### Operational
*   **Shipments:** Pickup/Delivery windows, AI metadata (assignedByAI, confidenceScore).
*   **Routes:** Optimization data, planned vs actual paths.
*   **Exceptions:** Type (fraud, geofence), Severity, AI confidence.

### AI & Auditing
*   **AI Workflow Runs:** Token usage, cost, trace IDs.
*   **Audit Logs:** Immutable record of actions (especially AI-driven ones).

---

## 5. Security & Auth
*   **Authentication:** Clerk.
*   **Role:** `manager` or `admin`.
*   **Capabilities:** Full read/write access to company operational data. Can trigger AI mutations.
