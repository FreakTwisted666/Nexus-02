# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NEXUS is an AI-native, mobile-first fleet management platform for last-mile logistics in the Philippines. It combines:
- **Convex** for reactive backend (TypeScript)
- **Google Genkit** for AI orchestration with Gemini 2.0 Flash
- **Expo React Native** for dual mobile apps (Manager & Driver)
- **Clerk** for authentication
- **OpenRouteService** for mapping/routing

## Architecture

This is a **monorepo** structure with three main components:

```
nexus-02/
├── ai/             # AI Module: Genkit flows, tools, and prompts
├── apps/
│   ├── manager/    # Fleet Manager app (Expo React Native)
│   └── driver/     # Driver app (Expo React Native)
├── convex/         # Backend: schema, queries, mutations, actions
└── docs/           # Project documentation
```

### Mobile Apps (Expo)

Both apps share the same tech stack:
- React Native 0.81.5 via Expo ~54.0
- NativeWind 4.x for Tailwind CSS styling
- React Navigation 7.x for navigation
- Clerk Expo for authentication
- Convex client for reactive data

**Color System** (defined in `tailwind.config.js`):
- `primary`: #0EA5E9 (Nexus Blue)
- `secondary`: #10B981 (Emerald Green - success/secure states)
- `danger`: #EF4444 (Critical Red - fraud/alerts)
- `warning`: #F59E0B (Alert Orange)

### Convex Backend

The Convex directory contains:
- `schema.ts` - Complete data model (see `convex/SPEC.md`)
- `queries/` - Read-only data access functions
- `mutations/` - Write operations
- `actions/` - Server-side logic that can call external APIs and AI flows

**Key Concept**: AI workflows live in the root `ai/` directory as Genkit flows. Convex `actions` call these flows via HTTP or specialized triggers. Flows use Genkit `tools` to query Convex data via `ctx.runQuery()`.

### AI Module (Genkit)

The `ai/` directory contains:
- `genkit.config.ts` - Genkit initialization and plugin config
- `flows/` - AI business logic (Auto-dispatch, Fraud detection)
- `tools/` - Reusable functions for flows (Convex access, Maps)
- `prompts/` - DotPrompt template files
- `rag/` - Vector store and document processing logic

## Development Commands

### Mobile Apps

```bash
# Manager App
cd apps/manager
npm start          # Start Expo dev server
npm run android    # Run on Android emulator/device
npm run ios        # Run on iOS simulator (macOS only)

# Driver App
cd apps/driver
npm start
npm run android
npm run ios
```

### Convex Backend

```bash
# Development (from project root)
npx convex dev

# Deploy to production
npx convex deploy --prod

# Generate types for TypeScript
npx convex dev --typecheck=generate
```

### AI Workflows (Genkit)

```bash
# Start Genkit Developer UI (for testing flows)
genkit start -- npx tsx convex/ai/flows/autoDispatch.ts

# Run specific flow tests
npm run test:genkit
```

## Project Standards

### Type Safety

- **TypeScript strict mode is enabled** in both apps (`tsconfig.json`)
- **No `any` types** - use explicit types or `unknown`
- **Zod for validation** - All Genkit flow inputs/outputs must use Zod schemas
- **Convex validators** - Use `v.object()`, `v.string()`, etc. for schema definitions

### Testing

- **Vitest** for unit/integration tests (Convex functions, Genkit flows)
- **Detox** for E2E mobile testing
- Target **80%+ coverage** on core logistics logic (dispatching, fraud detection)

### Code Quality

- **Prettier** for formatting (standard defaults)
- **ESLint** with React/TypeScript rules
- Keep Convex functions modular; extract complex AI logic into Genkit flows
- **Automated Monitoring:** The `continuous-quality-monitor` workflow runs in the background to track complexity and metrics changes.

### Documentation

- **Docstrings required** for all exported Convex functions and Genkit flows
- **OpenTelemetry tracing** on all AI workflows (visible in Firebase Console)

## Manager App Structure

The Manager App is the command center for fleet operations.

**Directory Structure:**
```
apps/manager/
├── Screens/
│   ├── DashboardScreen.tsx          # KPI overview, active routes summary
│   ├── LiveMapScreen.tsx            # Real-time driver tracking map
│   ├── ExceptionCenterScreen.tsx    # Fraud alerts, failed deliveries inbox
│   ├── AICommandScreen.tsx          # Conversational assistant interface
│   ├── ShipmentListScreen.tsx       # CRUD shipments, drag-and-drop assignment
│   └── SettingsScreen.tsx           # AI model config, notifications
│
├── Components/
│   ├── DriverPin.tsx                # Animated map marker with status/bearing
│   ├── AIRecommendationCard.tsx     # UI for dispatch suggestions with reasoning
│   ├── ExceptionCard.tsx            # Alert item with severity badge
│   ├── ChatMessage.tsx              # Assistant conversation bubble (Streaming)
│   └── ShipmentCard.tsx             # Swipeable shipment list item
│
├── Hooks/
│   ├── useConvexQuery.ts            # Reactive subscriptions (Live Data)
│   ├── useAIWorkflow.ts             # Wrapper for calling Convex Actions (Genkit)
│   ├── useNotifications.ts          # Push notification handler
│   └── useOfflineQueue.ts           # Sync handling (if needed)
│
└── Services/
    ├── convexClient.ts              # Client initialization
    ├── authService.ts               # Clerk integration
    └── mapService.ts                # Mapbox/Google Maps wrapper
```

**Key Features:**
- **Live Operations Map:** Real-time driver pins with "Pulse" animation, route overlays
- **AI Command Center:** Streaming chat interface with quick actions and voice input
- **Exception Center:** Inbox-style feed with severity coding (Critical/High/Medium)
- **Shipment Management:** "AI Suggest" button triggers auto-dispatch ranking

**User Persona:** Fleet Manager overseeing 10-50 drivers, mobile-first, needs instant alerts and AI assistance.

## Driver App Structure

The Driver App is an offline-first mobile application for field operators.

**Directory Structure:**
```
apps/driver/
├── Screens/
│   ├── RouteScreen.tsx              # Turn-by-turn navigation & Route overview
│   ├── PODCaptureScreen.tsx         # Photo + signature capture with geofence check
│   ├── ChecklistScreen.tsx          # Pre-route vehicle inspection
│   └── HistoryScreen.tsx            # Completed deliveries list
│
├── Components/
│   ├── NavigationMap.tsx            # Offline-capable map component
│   ├── DeliveryCard.tsx             # Next stop summary (Customer info, package details)
│   ├── PhotoCapture.tsx             # Camera interface with geofence validation overlay
│   └── SignaturePad.tsx             # Canvas for customer signature
│
├── Hooks/
│   ├── useGPSTracking.ts            # Background location updates & telemetry
│   ├── useFraudDetection.ts         # VPN/mock location checks
│   ├── useOfflinePOD.ts             # Queue POD data in AsyncStorage for sync
│   └── useRouteNavigation.ts        # Turn-by-turn directions logic
│
└── Services/
    ├── gpsService.ts                # Foreground + background location handling
    ├── vpnDetector.ts               # VPN/proxy detection logic
    └── offlineStorage.ts            # AsyncStorage wrapper for POD queue
```

**Key Features:**
- **Route Navigation:** Turn-by-turn directions, "Next Stop" card, ETA updates
- **POD Capture:** Camera with geofence validation (warns if >100m from target)
- **Fraud Prevention:** VPN detection blocks route start, mock location checks every 30s
- **Offline Mode:** Route data cached, POD photos queued, background sync every 60s

**User Persona:** Driver operating basic Android devices, intermittent 3G coverage, 15-30 deliveries/shift.

## AI Architecture (Genkit)

### Core Flows

1. **autoDispatchFlow** - Assigns shipments to drivers optimally based on location, traffic, capacity
2. **fraudDetectionFlow** - Analyzes GPS logs for anomalies (teleportation, mock locations)
3. **predictiveMaintenanceFlow** - Predicts vehicle service needs using RAG
4. **managerAssistantFlow** - Conversational agent for natural language fleet queries

### Flow Structure

```typescript
// Typical Genkit flow pattern
export const myFlow = ai.defineFlow(
  {
    name: 'myFlow',
    inputSchema: z.object({ ... }),
    outputSchema: z.object({ ... }),
  },
  async (input, flowContext) => {
    // ...
  }
);
```

#### Key Flow Types

**AutoDispatchInput:**
```typescript
{
  companyId: string;
  timeWindow: string; // e.g. "2 hours"
  maxRecommendations: number; // default 3
}
```

**AutoDispatchOutput:**
```typescript
{
  recommendations: Array<{
    shipmentId: string;
    driverId: string;
    driverName: string;
    confidence: number; // 0-1
    reasoning: string;
    estimatedCompletion: string;
    route: {
      distance: number;
      duration: number;
      trafficDelay: number;
    };
  }>;
  alternativeOptions: Array<{
    scenario: string;
    tradeoffs: string;
  }>;
  reasoning: string;
  tokensUsed: number;
}
```

### Tools (Convex Bridge)

Tools are LLM-callable functions that access Convex data:

- **getUnassignedShipments** - Retrieves pending shipments needing driver assignment
- **getActiveDrivers** - Retrieves available drivers with real-time GPS locations
- **calculateRouteDistance** - Calculates driving distance/time via OpenRouteService
- **checkGeofenceViolation** - Validates if GPS is within acceptable range

```typescript
export const getActiveDrivers = ai.defineTool(
  {
    name: 'getActiveDrivers',
    description: 'Retrieves drivers available for assignment',
    inputSchema: z.object({ companyId: z.string() }),
    outputSchema: z.array(z.object({ ... })),
  },
  async ({ companyId }, context) => {
    return await context.runQuery('drivers:listActive', { companyId });
  }
);
```

## Data Model (Convex Schema)

Complete schema in `convex/schema.ts`. Key tables:

### Core Entities
- **companies** - Multi-tenant with AI config (preferredModel, monthlyBudget, bringOwnKey, customApiKey)
- **vehicles** - Fleet inventory with capacity (weight, volume, parcels), status, maintenance dates
- **drivers** - Profiles with GPS location, performance metrics (completionRate, avgDeliveryTime, fraudIncidents)
- **customers** - Delivery recipients with default addresses and coordinates

### Operational Data
- **shipments** - Orders with pickup/delivery coordinates, time windows, package details, POD data, AI metadata
- **routes** - Multi-stop routes with optimized order, planned vs actual GPS tracking
- **gps_logs** - High-frequency telemetry (coordinates, accuracy, speed, isMockLocation, isVPNDetected)

### AI & Monitoring
- **exceptions** - Fraud alerts, geofence violations with severity and AI confidence
- **ai_workflow_runs** - Observability: model, tokens, cost, latency, traceId
- **audit_logs** - Compliance trail with userId, action, changes, metadata

### Knowledge Base
- **knowledge_docs** - RAG documents with vector embeddings (768 dimensions) for vehicle maintenance, traffic patterns

**Important Indexes:**
- `drivers.by_company`, `drivers.by_status`
- `shipments.by_company`, `shipments.by_status`, `shipments.by_driver`
- `gps_logs.by_driver_time`, `gps_logs.by_timestamp`
- `ai_workflow_runs.by_company`, `ai_workflow_runs.by_flow`
- `knowledge_docs.by_embedding` (vector search)

## Security & Authentication

### Clerk Integration

All apps use Clerk for authentication with JWT tokens:

```typescript
// Mobile apps use Clerk Expo
import { useAuth } from '@clerk/clerk-expo';

export function useConvexAuth() {
  const { getToken } = useAuth();
  const client = new ConvexHttpClient(CONVEX_URL, {
    auth: async () => {
      const token = await getToken({ template: "convex" });
      return token ?? undefined;
    },
  });
  return client;
}
```

### Role-Based Access Control (RBAC)

**Roles:**
- **manager** - Full read/write access to company operational data, can trigger AI mutations
- **admin** - Same as manager plus system configuration
- **driver** - Can only access own data, write GPS logs and POD updates

```typescript
// convex/lib/auth.ts
export async function requireRole(ctx: ActionCtx, allowedRoles: string[]) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Unauthorized");

  const user = await ctx.runQuery("users:get", { userId: identity.subject });
  if (!allowedRoles.includes(user.role)) {
    throw new Error(`Forbidden: Requires one of [${allowedRoles.join(', ')}]`);
  }
  return user;
}
```

**Data Access Patterns:**
- All Convex functions must filter by `companyId`
- Drivers can only read/write their own data (filtered by `userId`)
- Managers have full access to their company's data

## Important Patterns

### Multi-Tenancy

Every Convex function must scope data by company:

```typescript
export default query(async (ctx, args) => {
  const identity = await ctx.auth.getUserIdentity();
  const company = await ctx.runQuery("companies:getByUser", { userId: identity.subject });
  return await ctx.runQuery("shipments:list", { companyId: company._id });
});
```

### AI Cost Tracking

Every Genkit flow execution must log to `ai_workflow_runs`:

```typescript
await flowContext.runMutation('ai_workflow_runs:create', {
  companyId: input.companyId,
  flowName: 'autoDispatchFlow',
  input,
  output: result.output,
  model: 'gemini-2.0-flash',
  tokensUsed: { input: 100, output: 200, total: 300 },
  costUSD: 0.0017,
  latencyMs: Date.now() - startTime,
  status: 'success',
  traceId: flowContext.traceId,
  triggeredBy: flowContext.userId,
  timestamp: Date.now(),
});
```

### Fraud Detection

**Teleportation Detection** (impossible GPS movement):

```typescript
// Speed > 200 km/h indicates teleportation fraud
const distance = haversineDistance(prev.lat, prev.lng, curr.lat, curr.lng);
const timeDiff = (curr.timestamp - prev.timestamp) / 1000; // seconds
const speed = (distance / timeDiff) * 3.6; // km/h

if (speed > 200) {
  return { isFraudulent: true, fraudType: 'teleportation', evidence: `Speed: ${speed} km/h` };
}
```

**Client-Side Detection** (Driver App):
- VPN check on app launch (blocks route start if detected)
- Mock location check every 30 seconds during route
- If fraud detected: pause route + alert manager via push notification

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

## External Services

| Service | Purpose | Pricing/Quota |
|---------|---------|---------------|
| **Gemini 2.0 Flash** | Primary AI model | $0.075/1M input tokens |
| **OpenRouteService** | Mapping/routing | 2,500 free calls/day |
| **Clerk** | Authentication | JWT tokens, RBAC support |
| **Firebase** | Observability | Trace storage, Genkit monitoring |

## Environment Variables

Create `.env` file in project root or set via Convex dashboard:

```bash
# Convex
CONVEX_DEPLOYMENT=prod:nexus-fleet

# Clerk
CLERK_ISSUER_URL=https://clerk.nexus.com
CLERK_WEBHOOK_SECRET=whsec_xxxxx

# AI Services
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXX
OPENAI_API_KEY=sk-xxxxx  # Optional fallback model

# Mapping
OPENROUTE_API_KEY=5b3ce3597851110001cf6248xxxxx

# Firebase
FIREBASE_PROJECT_ID=nexus-fleet-prod

# Feature Flags
ENABLE_AI_AUTO_DISPATCH=true
ENABLE_FRAUD_DETECTION=true
ENABLE_GENKIT_TRACING=true
```

## Testing

### Unit Tests (Vitest)

```typescript
// convex/ai/flows/__tests__/autoDispatch.test.ts
import { describe, it, expect, vi } from 'vitest';
import { autoDispatchFlow } from '../autoDispatch';

describe('Auto-Dispatch Flow', () => {
  it('should recommend 3 drivers for 3 pending shipments', async () => {
    const mockContext = {
      runQuery: vi.fn()
        .mockResolvedValueOnce([/* shipments */])
        .mockResolvedValueOnce([/* drivers */]),
      runMutation: vi.fn(),
      traceId: 'test-trace-123',
      userId: 'test-user',
    };

    const result = await autoDispatchFlow(
      { companyId: 'comp_test', timeWindow: '2 hours' },
      mockContext
    );

    expect(result.recommendations).toHaveLength(3);
    expect(result.recommendations[0].confidence).toBeGreaterThan(0.7);
  });
});
```

### E2E Tests (Detox)

```typescript
// manager-app/e2e/autoDispatch.test.ts
describe('AI Auto-Dispatch', () => {
  it('should display AI recommendations when tapping "Auto-Assign"', async () => {
    await element(by.id('shipments-tab')).tap();
    await element(by.id('auto-assign-button')).tap();

    await waitFor(element(by.id('ai-recommendations')))
      .toBeVisible()
      .withTimeout(5000);

    await expect(element(by.id('recommendation-card-0'))).toBeVisible();
  });
});
```

## Deployment

### Production Deployment

```bash
# Deploy Convex backend
npx convex deploy --prod

# Deploy mobile apps via EAS
cd apps/manager && eas build --platform all --profile production
cd apps/driver && eas build --platform all --profile production
```

### Deployment Checklist

- [ ] All Convex functions deployed without errors
- [ ] Genkit flows tested in Developer UI
- [ ] Environment variables configured in production
- [ ] Firebase project initialized and telemetry enabled
- [ ] Clerk authentication configured for production
- [ ] E2E tests passing on staging environment

## 🦆 Rubber Duck Debugging Mode

A structured debugging framework activated with `/duck`:

```bash
/duck My API keeps returning 401
/duck The component won't render
```

### The 6-Stage Framework

| Stage | Goal | Key Actions |
|-------|------|-------------|
| **DEFINE** | Crystallize the problem | One sentence, expected vs actual, timeline |
| **GATHER** | Build context | What changed? Recent commits, logs |
| **CHALLENGE** | Test assumptions | "How do you KNOW that's true?" |
| **HYPOTHESIZE** | Rank theories | Occam's Razor - simplest first |
| **TEST** | Systematic verification | One thing at a time, track state |
| **SOLVE** | Fix and learn | Root cause, prevention, post-mortem |

### Files

- **Agent:** `.claude/agents/rubber-duck.md`
- **Skill:** `.agent/skills/rubber-duck/SKILL.md`
- **Workflow:** `.agent/workflows/duck.md`
- **Sessions:** `.claude/DEBUG_SESSIONS.md`

### Quick Commands (During Session)

- `what have we tried?` - Shows DEBUG STATE
- `let's move on` - Next stage
- `exit duck mode` - End session

---

## References

- **convex/SPEC.md** - Backend technical specification (schema, AI flows, security)
- **apps/manager/SPEC.md** - Manager app specification (screens, components, features)
- **apps/driver/SPEC.md** - Driver app specification (offline architecture, fraud detection)
- **PRD.md** - Product requirements and success metrics
- **docs/standards.md** - Type safety, testing, and documentation rules
- **SPEC.md** (root) - Complete system architecture and implementation guide
