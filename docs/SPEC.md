# NEXUS Fleet Management Platform
## Complete Technical Specification v2.1

> **Architecture Update (2026-01-21):** NEXUS is now a **single mobile application** (`apps/nexus/`) with role-based UI. Users see different screens based on their role in the Convex `users` table (admin/manager → ManagerStack, driver → DriverStack). The legacy `apps/manager` and `apps/driver` directories are retained for reference only.

---

## 1. Executive Overview

### 1.1 Product Vision
NEXUS is an **AI-native, mobile-first fleet management platform** engineered for last-mile logistics operations in the Philippines. By combining real-time reactive data streams (Convex), production-grade AI orchestration (Google Genkit), and a **unified native mobile application with role-based UI**, NEXUS delivers sub-second operational intelligence to managers and drivers in the field.

Unlike traditional fleet systems that bolt AI onto legacy architectures, NEXUS is **designed from the ground up** with AI as a core infrastructure layer—enabling autonomous decision-making, intelligent fraud detection, and conversational operational control.

### 1.2 Core Pillars

**🚀 AI-Native Architecture**
*   Every operational decision (dispatch, maintenance, routing) flows through observable AI workflows.
*   LLMs have direct, type-safe access to live fleet data via Genkit tool calling.
*   Zero-latency AI responses through Convex's reactive backend.

**📱 Total Mobility**
*   Manager and Driver apps as first-class citizens (no web dashboard dependency).
*   Offline-first design for rural Philippines connectivity challenges.
*   Sub-2-second data synchronization on 3G networks.

**🔍 Production Observability**
*   OpenTelemetry traces for every AI decision and fleet operation.
*   Real-time cost tracking per AI workflow invocation.
*   Compliance-ready audit trails for data privacy regulations.

**🛡️ Proactive Fraud Prevention**
*   AI-powered anomaly detection (teleportation, VPN usage, geofence violations).
*   Predictive alerts before fraud occurs, not reactive logging.
*   Geofence-locked proof of delivery with ML verification.

### 1.3 Strategic Goals

| Goal | Success Metric |
|------|---------------|
| **Autonomous Operations** | 70% of dispatch decisions AI-recommended, 90% accepted by managers |
| **Fraud Reduction** | 95% detection rate for location spoofing and route deviation |
| **Operational Speed** | <3 second AI response time for dispatch/routing queries |
| **Cost Efficiency** | <$0.05 per AI-powered dispatch recommendation |
| **System Reliability** | 99.5% uptime for Convex + Genkit infrastructure |

### 1.4 Non-Goals (Phase 1)
*   ❌ Customer-facing tracking portals (B2C interface)
*   ❌ E-commerce platform integrations (Shopify, Lazada)
*   ❌ Payroll and financial accounting modules
*   ❌ Web-based dashboard (mobile-only by design)

---

## 2. Personas & User Journeys

### 2.1 Fleet Manager (Primary User)

**Profile**
*   Oversees 10-50 drivers across Metro Manila and nearby provinces
*   Frequently in transit between warehouse and customer sites
*   Relies on mobile device as primary management tool
*   Limited technical background, expects consumer-app UX

**Critical User Stories**

| User Story | AI/Genkit Role | Acceptance Criteria |
|-----------|----------------|---------------------|
| "I want instant alerts when a driver goes off-route so I can call them immediately" | Genkit anomaly detection flow triggers push notification | Alert received within 30 seconds of deviation |
| "I need the system to suggest driver assignments for new orders while I'm driving" | Genkit auto-dispatch flow with tool calls to live GPS data | 3 AI-ranked recommendations appear within 3 seconds |
| "I want to ask 'Which drivers are behind schedule?' in plain English" | Genkit conversational assistant with Convex query tools | Natural language response with actionable data |
| "I need proof that delivery photos weren't faked" | Genkit vision model verifies geofence + image authenticity | Photos flagged as suspicious if >100m from target |

### 2.2 Driver (Field Operator)

**Profile**
*   Operates basic Android devices (often budget models)
*   Works in areas with intermittent 3G/4G coverage
*   Completes 15-30 deliveries per shift
*   Limited English proficiency (Tagalog interface required)

**Critical User Stories**

| User Story | AI/Genkit Role | Acceptance Criteria |
|-----------|----------------|---------------------|
| "I need turn-by-turn navigation that works offline" | Genkit pre-generates route corridors for offline caching | Navigation continues without signal for 2+ hours |
| "I want to capture proof of delivery even without internet" | Offline queue syncs via Convex when connection restored | Photos uploaded within 60 seconds of regaining signal |
| "The app should prevent me from starting my route if my GPS is being spoofed" | Genkit fraud detection flow blocks route start | Mock location detected 100% of the time in tests |

### 2.3 System Administrator (Technical Operator)

**Profile**
*   Manages API keys, model configurations, and audit logs
*   Monitors AI performance and cost metrics
*   Ensures compliance with Philippines Data Privacy Act

**Critical User Stories**

| User Story | AI/Genkit Role | Acceptance Criteria |
|-----------|----------------|---------------------|
| "I need to switch from Gemini to GPT-4 without code changes" | Genkit multi-provider abstraction | Model swap via config file, zero downtime |
| "I want to see why the AI recommended a specific driver assignment" | Genkit trace inspector shows full reasoning chain | OpenTelemetry trace accessible via Firebase console |
| "I need to cap AI spending at $500/month" | Genkit cost tracking + rate limiting | System auto-throttles when 90% budget reached |

---

## 3. System Architecture

> **Detailed Implementation Guide:** [Backend Specification](./convex/SPEC.md)

### 3.1 High-Level Component Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        MOBILE CLIENT                                 │
│  ┌──────────────────────────────────────────────────────────┐      │
│  │     NEXUS App (Expo) - Single App, Role-Based UI         │      │
│  │  ┌─────────────────────┐    ┌─────────────────────┐     │      │
│  │  │   Manager Role      │    │    Driver Role       │     │      │
│  │  │  • AI Command Center│    │  • Route Navigation  │     │      │
│  │  │  • Live Fleet Map   │    │  • POD Capture       │     │      │
│  │  │  • Exception Inbox  │    │  • Offline Queue     │     │      │
│  │  └─────────────────────┘    └─────────────────────┘     │      │
│  │                                                            │      │
│  │  Role determined via users table after Clerk auth          │      │
│  └───────────────────────────────────────────────────────────┘      │
│           │                               │                         │
│           │         WebSocket (Convex Sync)                         │
│           │                               │                         │
└───────────┼───────────────────────────────┼─────────────────────────┘
            │                               │
            └───────────────┬───────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     CONVEX BACKEND                                   │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                  QUERIES & MUTATIONS                         │   │
│  │  • Reactive data subscriptions (useQuery hooks)             │   │
│  │  • GPS log ingestion with teleportation checks              │   │
│  │  • Multi-tenant access control (ctx.auth)                   │   │
│  └──────────────────────────┬──────────────────────────────────┘   │
│                             │                                        │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    CONVEX ACTIONS                            │   │
│  │  • Calls Genkit flows via HTTP/SDK                          │   │
│  └──────────────────────────┬──────────────────────────────────┘   │
│                             │                                        │
│                             ▼                                        │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │              GENKIT AI MODULE (./ai)                         │   │
│  │  ┌────────────────────────────────────────────────────┐     │   │
│  │  │  ╔══════════════════════════════════════════════╗  │     │   │
│  │  │  ║  FLOWS (AI Workflows)                       ║  │     │   │
│  │  │  ║  • autoDispatchFlow                         ║  │     │   │
│  │  │  ║  • predictiveMaintenanceFlow                ║  │     │   │
│  │  │  ║  • fraudDetectionFlow                       ║  │     │   │
│  │  │  ║  • managerAssistantFlow                     ║  │     │   │
│  │  │  ║  • routeOptimizationFlow                    ║  │     │   │
│  │  │  ╚══════════════════════════════════════════════╝  │     │   │
│  │  │                                                     │     │   │
│  │  │  ╔══════════════════════════════════════════════╗  │     │   │
│  │  │  ║  TOOLS (Convex Data Bridge)                 ║  │     │   │
│  │  │  ║  • getUnassignedShipments                   ║  │     │   │
│  │  │  ║  • getActiveDriverLocations                 ║  │     │   │
│  │  │  ║  • calculateRouteDistance                   ║  │     │   │
│  │  │  ║  • getVehicleMaintenance                    ║  │     │   │
│  │  │  ║  • checkGeofenceViolation                   ║  │     │   │
│  │  │  ╚══════════════════════════════════════════════╝  │     │   │
│  │  │                                                     │     │   │
│  │  │  ╔══════════════════════════════════════════════╗  │     │   │
│  │  │  ║  PROMPTS (DotPrompt Templates)              ║  │     │   │
│  │  │  ║  • dispatch-optimizer.prompt                ║  │     │   │
│  │  │  ║  • maintenance-analyzer.prompt              ║  │     │   │
│  │  │  ║  • fraud-classifier.prompt                  ║  │     │   │
│  │  │  ╚══════════════════════════════════════════════╝  │     │   │
│  │  │                                                     │     │   │
│  │  │  ╔══════════════════════════════════════════════╗  │     │   │
│  │  │  ║  RAG (Knowledge Retrieval)                  ║  │     │   │
│  │  │  ║  • Vehicle maintenance manuals (Firestore)  ║  │     │   │
│  │  │  ║  • Historical dispatch patterns             ║  │     │   │
│  │  │  ║  • Manila traffic knowledge base            ║  │     │   │
│  │  │  ╚══════════════════════════════════════════════╝  │     │   │
│  │  └────────────────────────────────────────────────────┘     │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │              CONVEX FILE STORAGE                             │   │
│  │  • POD photos • Driver licenses • Vehicle docs              │   │
│  └─────────────────────────────────────────────────────────────┘   │
└───────────────────────┬─────────────────────────────────────────────┘
                        │
                        │ OpenTelemetry Export
                        ▼
┌─────────────────────────────────────────────────────────────────────┐
│                 OBSERVABILITY LAYER                                  │
│  ┌──────────────────────┐    ┌──────────────────────┐              │
│  │  Firebase Console    │    │  Cloud Logging       │              │
│  │  • Genkit Traces     │    │  • Audit Logs        │              │
│  │  • Token Usage       │    │  • Error Reports     │              │
│  │  • Latency Metrics   │    │  • Cost Analytics    │              │
│  └──────────────────────┘    └──────────────────────┘              │
└─────────────────────────────────────────────────────────────────────┘
                        │
                        │ API Calls
                        ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    EXTERNAL SERVICES                                 │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────────┐   │
│  │  Google Gemini  │  │  OpenRouteAPI   │  │  Clerk Auth      │   │
│  │  (AI Models)    │  │  (Mapping)      │  │  (Identity)      │   │
│  └─────────────────┘  └─────────────────┘  └──────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.2 Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Mobile Clients** | React Native (Expo) | Code sharing between iOS/Android, 60fps performance, OTA updates |
| **Backend Runtime** | Convex | Serverless TypeScript, reactive subscriptions, sub-second latency |
| **AI Orchestration** | Google Genkit | Production-grade LLM workflows, multi-provider support, observability |
| **AI Models** | Google Gemini 2.0 Flash (primary) | Cost-effective ($0.002/call), 2M context, multimodal (images + text) |
| **Authentication** | Clerk | Pre-built mobile UI, JWT tokens, RBAC support |
| **Mapping/Routing** | OpenRouteService | Free tier (2,500 calls/day), Philippines road data, offline capable |
| **Observability** | Firebase + OpenTelemetry | Real-time trace inspection, cost tracking, regulatory compliance |
| **File Storage** | Convex Storage | Native integration, signed URLs, automatic CDN |

### 3.3 Data Flow: AI-Powered Auto-Dispatch

```
[Manager taps "Auto-Assign Orders" button]
             │
             ▼
[Manager App] → Convex Action: runAutoDispatch({ companyId, timeWindow })
                      │
                      ▼
                [Genkit Flow: autoDispatchFlow]
                      │
                      ├─→ [Tool: getUnassignedShipments]
                      │        └─→ Convex Query: shipments.listPending()
                      │                 └─→ Returns: [{id, location, priority}]
                      │
                      ├─→ [Tool: getActiveDrivers]
                      │        └─→ Convex Query: drivers.listActive()
                      │                 └─→ Returns: [{id, currentLocation, capacity}]
                      │
                      ├─→ [Tool: calculateRouteDistance]
                      │        └─→ OpenRouteService API
                      │                 └─→ Returns: {distance, duration, traffic}
                      │
                      ├─→ [Gemini 2.0 Flash] 
                      │        Prompt: "Optimize assignments considering..."
                      │        Context: Shipments + Drivers + Routes
                      │        Output: [{shipmentId, driverId, confidence, reasoning}]
                      │
                      └─→ [OpenTelemetry Trace]
                               └─→ Firebase Console
                                        • Total latency: 2.1s
                                        • Tokens used: 850
                                        • Cost: $0.0017
                      │
                      ▼
[Convex Mutation: audit_logs.create]
      └─→ Immutable record: "AI recommended X, Y, Z at 14:35:22"
                      │
                      ▼
[Manager App receives reactive update]
      └─→ UI displays 3 AI-ranked recommendations with "Approve" buttons
```

---

## 4. Data Model & Convex Schema

### 4.1 Complete Schema Definition

```typescript
// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ===== CORE ENTITIES =====
  companies: defineTable({
    name: v.string(),
    address: v.string(),
    subscriptionTier: v.string(), // free, pro, enterprise
    aiConfig: v.object({
      preferredModel: v.string(), // "gemini-2.0-flash" | "gpt-4o-mini"
      monthlyBudget: v.number(),
      bringOwnKey: v.boolean(),
      customApiKey: v.optional(v.string()),
    }),
  }),

  vehicles: defineTable({
    companyId: v.id("companies"),
    plateNumber: v.string(),
    type: v.string(), // van, truck, motorcycle
    capacity: v.object({
      weight: v.number(), // kg
      volume: v.number(), // cubic meters
      parcels: v.number(),
    }),
    status: v.string(), // active, maintenance, idle, decommissioned
    mileage: v.number(),
    lastServiceDate: v.number(), // Unix timestamp
    nextServiceDue: v.number(),
  })
    .index("by_company", ["companyId"])
    .index("by_status", ["companyId", "status"]),

  drivers: defineTable({
    companyId: v.id("companies"),
    userId: v.string(), // Clerk user ID
    name: v.string(),
    phone: v.string(),
    licenseNumber: v.string(),
    licenseExpiry: v.number(),
    assignedVehicleId: v.optional(v.id("vehicles")),
    status: v.string(), // active, on_route, offline, suspended
    currentLocation: v.optional(v.object({
      lat: v.number(),
      lng: v.number(),
      timestamp: v.number(),
      accuracy: v.number(),
    })),
    performanceMetrics: v.object({
      completionRate: v.number(), // 0-1
      avgDeliveryTime: v.number(), // minutes
      fraudIncidents: v.number(),
    }),
  })
    .index("by_company", ["companyId"])
    .index("by_status", ["companyId", "status"])
    .index("by_user", ["userId"]),

  customers: defineTable({
    companyId: v.id("companies"),
    name: v.string(),
    phone: v.string(),
    defaultAddress: v.object({
      street: v.string(),
      city: v.string(),
      coordinates: v.object({ lat: v.number(), lng: v.number() }),
    }),
  }).index("by_company", ["companyId"]),

  // ===== OPERATIONAL DATA =====
  shipments: defineTable({
    companyId: v.id("companies"),
    customerId: v.id("customers"),
    driverId: v.optional(v.id("drivers")),
    status: v.string(), // pending, assigned, in_transit, delivered, failed, cancelled
    priority: v.string(), // low, medium, high, urgent
    
    pickup: v.object({
      address: v.string(),
      coordinates: v.object({ lat: v.number(), lng: v.number() }),
      timeWindow: v.object({ start: v.number(), end: v.number() }),
    }),
    
    delivery: v.object({
      address: v.string(),
      coordinates: v.object({ lat: v.number(), lng: v.number() }),
      timeWindow: v.object({ start: v.number(), end: v.number() }),
      instructions: v.optional(v.string()),
    }),
    
    package: v.object({
      weight: v.number(),
      dimensions: v.optional(v.object({ l: v.number(), w: v.number(), h: v.number() })),
      description: v.string(),
    }),
    
    podId: v.optional(v.id("_storage")), // Proof of delivery photo
    podSignature: v.optional(v.string()), // Base64 signature
    podTimestamp: v.optional(v.number()),
    podLocation: v.optional(v.object({ lat: v.number(), lng: v.number() })),
    
    aiMetadata: v.optional(v.object({
      assignedByAI: v.boolean(),
      confidenceScore: v.number(),
      reasoning: v.string(),
      modelUsed: v.string(),
    })),
    
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_company", ["companyId"])
    .index("by_status", ["companyId", "status"])
    .index("by_driver", ["driverId", "status"]),

  routes: defineTable({
    companyId: v.id("companies"),
    driverId: v.id("drivers"),
    vehicleId: v.id("vehicles"),
    status: v.string(), // planned, active, completed, abandoned
    
    shipmentIds: v.array(v.id("shipments")),
    optimizedOrder: v.array(v.number()), // Indices for shipment order
    
    plannedRoute: v.object({
      coordinates: v.array(v.object({ lat: v.number(), lng: v.number() })),
      distance: v.number(), // meters
      estimatedDuration: v.number(), // minutes
      generatedByAI: v.boolean(),
    }),
    
    actualRoute: v.optional(v.array(v.object({
      lat: v.number(),
      lng: v.number(),
      timestamp: v.number(),
    }))),
    
    startTime: v.optional(v.number()),
    endTime: v.optional(v.number()),
  })
    .index("by_company", ["companyId"])
    .index("by_driver", ["driverId", "status"]),

  // ===== GPS & TELEMETRY =====
  gps_logs: defineTable({
    driverId: v.id("drivers"),
    timestamp: v.number(),
    coordinates: v.object({ lat: v.number(), lng: v.number() }),
    accuracy: v.number(), // meters
    speed: v.optional(v.number()), // km/h
    heading: v.optional(v.number()), // degrees
    isMockLocation: v.boolean(),
    isVPNDetected: v.boolean(),
    batteryLevel: v.optional(v.number()),
  })
    .index("by_driver_time", ["driverId", "timestamp"])
    .index("by_timestamp", ["timestamp"]),

  // ===== AI & EXCEPTIONS =====
  exceptions: defineTable({
    companyId: v.id("companies"),
    type: v.string(), // fraud, geofence, delivery_failure, vehicle_breakdown
    severity: v.string(), // critical, high, medium, low
    resolved: v.boolean(),
    
    relatedEntityType: v.string(), // driver, shipment, vehicle
    relatedEntityId: v.string(),
    
    detectedByAI: v.boolean(),
    aiConfidence: v.optional(v.number()),
    
    description: v.string(),
    evidence: v.optional(v.object({
      gpsLogIds: v.optional(v.array(v.id("gps_logs"))),
      photoIds: v.optional(v.array(v.id("_storage"))),
      metadata: v.any(),
    })),
    
    resolvedBy: v.optional(v.string()), // Manager user ID
    resolvedAt: v.optional(v.number()),
    resolution: v.optional(v.string()),
    
    createdAt: v.number(),
  })
    .index("by_company_resolved", ["companyId", "resolved"])
    .index("by_severity", ["companyId", "severity", "resolved"]),

  // ===== AI WORKFLOWS =====
  ai_workflow_runs: defineTable({
    companyId: v.id("companies"),
    flowName: v.string(), // "autoDispatchFlow", "fraudDetectionFlow"
    
    input: v.any(),
    output: v.any(),
    
    model: v.string(), // "gemini-2.0-flash"
    tokensUsed: v.object({
      input: v.number(),
      output: v.number(),
      total: v.number(),
    }),
    costUSD: v.number(),
    
    latencyMs: v.number(),
    status: v.string(), // success, error, timeout
    errorMessage: v.optional(v.string()),
    
    traceId: v.string(), // OpenTelemetry trace ID for debugging
    
    triggeredBy: v.string(), // User ID or "system"
    timestamp: v.number(),
  })
    .index("by_company", ["companyId", "timestamp"])
    .index("by_flow", ["companyId", "flowName", "timestamp"]),

  // ===== AUDIT & COMPLIANCE =====
  audit_logs: defineTable({
    companyId: v.id("companies"),
    userId: v.string(), // Clerk user ID or "system"
    userRole: v.string(), // admin, manager, driver
    
    action: v.string(), // "shipment.created", "ai.dispatch.approved"
    entityType: v.string(), // shipment, driver, vehicle
    entityId: v.string(),
    
    changes: v.optional(v.object({
      before: v.any(),
      after: v.any(),
    })),
    
    metadata: v.any(),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    
    timestamp: v.number(),
  })
    .index("by_company_time", ["companyId", "timestamp"])
    .index("by_user", ["userId", "timestamp"]),

  // ===== RAG KNOWLEDGE BASE =====
  knowledge_docs: defineTable({
    companyId: v.optional(v.id("companies")), // null for global knowledge
    category: v.string(), // "vehicle_maintenance", "traffic_patterns", "regulations"
    
    title: v.string(),
    content: v.string(), // Full text for embedding
    embedding: v.array(v.number()), // Vector embedding (768 dimensions)
    
    metadata: v.object({
      source: v.string(),
      vehicleType: v.optional(v.string()),
      lastUpdated: v.number(),
    }),
  })
    .index("by_category", ["category"])
    .vectorIndex("by_embedding", {
      vectorField: "embedding",
      dimensions: 768,
      filterFields: ["companyId", "category"],
    }),
});
```

### 4.2 Data Relationships

```
companies (1) ────┬──── (n) vehicles
                  ├──── (n) drivers
                  ├──── (n) customers
                  ├──── (n) shipments
                  └──── (n) exceptions

shipments (1) ──── (1) customer
              └──── (0..1) driver

routes (1) ──── (1) driver
           ├──── (1) vehicle
           └──── (n) shipments

gps_logs (n) ──── (1) driver

ai_workflow_runs (n) ──── (1) company
```

---

## 5. AI Workflows with Genkit

### 5.1 Genkit Configuration & Setup

```typescript
// ai/genkit.config.ts
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';
import { firebase } from '@genkit-ai/firebase';

export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: process.env.GEMINI_API_KEY,
    }),
    firebase({
      projectId: process.env.FIREBASE_PROJECT_ID,
      // Enable production telemetry
      enableTelemetry: true,
    }),
  ],
  
  // Default model for all flows (can be overridden per-flow)
  model: 'googleai/gemini-2.0-flash',
  
  // Global configuration
  config: {
    temperature: 0.3, // Lower temp for deterministic operations
    maxOutputTokens: 2048,
  },
  
  // Cost tracking
  telemetry: {
    instrumentation: 'firebase',
    logger: 'firebase',
  },
});

// Helper to select model based on company config
export async function getModelForCompany(
  ctx: ActionCtx,
  companyId: Id<"companies">
) {
  const company = await ctx.runQuery("companies:get", { id: companyId });
  
  if (company.aiConfig.bringOwnKey && company.aiConfig.customApiKey) {
    return genkit({
      plugins: [
        googleAI({ apiKey: company.aiConfig.customApiKey }),
      ],
      model: company.aiConfig.preferredModel,
    });
  }
  
  return ai; // Use default shared API key
}
```

### 5.2 Core AI Workflows

#### 5.2.1 Auto-Dispatch Flow

```typescript
// ai/flows/autoDispatch.ts
import { ai } from '../genkit.config';
import { z } from 'zod';

const AutoDispatchInput = z.object({
  companyId: z.string(),
  timeWindow: z.string().default("2 hours"),
  maxRecommendations: z.number().default(3),
});

const AutoDispatchOutput = z.object({
  recommendations: z.array(z.object({
    shipmentId: z.string(),
    driverId: z.string(),
    driverName: z.string(),
    confidence: z.number().min(0).max(1),
    reasoning: z.string(),
    estimatedCompletion: z.string(),
    route: z.object({
      distance: z.number(),
      duration: z.number(),
      trafficDelay: z.number(),
    }),
  })),
  alternativeOptions: z.array(z.object({
    scenario: z.string(),
    tradeoffs: z.string(),
  })),
  reasoning: z.string(),
  tokensUsed: z.number(),
});

export const autoDispatchFlow = ai.defineFlow(
  {
    name: 'autoDispatchFlow',
    inputSchema: AutoDispatchInput,
    outputSchema: AutoDispatchOutput,
  },
  async (input, flowContext) => {
    const startTime = Date.now();
    
    // Step 1: Gather context using tools
    const [shipments, drivers] = await Promise.all([
      ai.tool('getUnassignedShipments')({ companyId: input.companyId }),
      ai.tool('getActiveDrivers')({ companyId: input.companyId }),
    ]);
    
    if (shipments.length === 0) {
      return {
        recommendations: [],
        alternativeOptions: [],
        reasoning: "No pending shipments to assign.",
        tokensUsed: 0,
      };
    }
    
    // Step 2: Calculate routes for all possible assignments
    const routeMatrix = await calculateRouteMatrix(shipments, drivers);
    
    // Step 3: Load Manila traffic patterns from RAG
    const trafficContext = await ai.retrieve('traffic-patterns-manila', {
      query: `Current traffic conditions for ${new Date().toLocaleTimeString()}`,
      topK: 3,
    });
    
    // Step 4: Run AI optimization
    const prompt = ai.prompt('dispatch-optimizer');
    const result = await prompt({
      shipments: JSON.stringify(shipments),
      drivers: JSON.stringify(drivers),
      routeMatrix: JSON.stringify(routeMatrix),
      trafficContext: trafficContext.map(doc => doc.content).join('\n'),
      timeWindow: input.timeWindow,
      maxRecommendations: input.maxRecommendations.toString(),
    });
    
    const latency = Date.now() - startTime;
    
    // Step 5: Log workflow execution
    await flowContext.runMutation('ai_workflow_runs:create', {
      companyId: input.companyId,
      flowName: 'autoDispatchFlow',
      input,
      output: result.output,
      model: 'gemini-2.0-flash',
      tokensUsed: result.usage,
      costUSD: calculateCost(result.usage),
      latencyMs: latency,
      status: 'success',
      traceId: flowContext.traceId,
      triggeredBy: flowContext.userId,
      timestamp: Date.now(),
    });
    
    return result.output;
  }
);
```

**DotPrompt Template**

```yaml
// ai/prompts/dispatch-optimizer.prompt
---
model: googleai/gemini-2.0-flash
config:
  temperature: 0.3
  maxOutputTokens: 2048
  topP: 0.95
input:
  schema:
    shipments: string
    drivers: string
    routeMatrix: string
    trafficContext: string
    timeWindow: string
    maxRecommendations: string
output:
  schema: AutoDispatchOutput
---

# ROLE
You are an expert logistics optimization AI for NEXUS Fleet Management, specializing in last-mile delivery operations in Metro Manila, Philippines.

# CONTEXT
Current Time: {{$now}}
Time Window: {{timeWindow}}
Traffic Conditions: {{trafficContext}}

# UNASSIGNED SHIPMENTS
{{shipments}}

# AVAILABLE DRIVERS
{{drivers}}

# ROUTE ANALYSIS
{{routeMatrix}}

# TASK
Recommend the optimal driver assignments for pending shipments. Consider:
1. **Proximity**: Minimize total distance traveled
2. **Capacity**: Respect vehicle weight/volume limits
3. **Traffic**: Account for Manila traffic patterns (EDSA, C5, Skyway congestion)
4. **Time Windows**: Prioritize deliveries with narrow time windows
5. **Driver Performance**: Prefer drivers with high completion rates
6. **Workload Balance**: Distribute work evenly across drivers

# OUTPUT REQUIREMENTS
- Provide {{maxRecommendations}} ranked recommendations
- Each recommendation must include:
  - Shipment ID and Driver ID mapping
  - Confidence score (0-1) based on constraint satisfaction
  - Clear reasoning in 1-2 sentences
  - Estimated completion time
  - Route details (distance, duration, traffic delays)
- Include 2 alternative scenarios (e.g., "If Driver A is unavailable...")
- Overall reasoning paragraph explaining optimization strategy

# CONSTRAINTS
- Never assign a shipment requiring a truck to a motorcycle driver
- Do not exceed driver's shift hours (8 hours max)
- Flag if delivery time windows cannot be met with high confidence

# EXAMPLE OUTPUT
```json
{
  "recommendations": [
    {
      "shipmentId": "ship_123",
      "driverId": "drv_456",
      "driverName": "Juan Dela Cruz",
      "confidence": 0.92,
      "reasoning": "Closest driver (3.2km away), vehicle has sufficient capacity (50kg available), and traffic is moderate on España Boulevard route",
      "estimatedCompletion": "14:45",
      "route": {
        "distance": 8500,
        "duration": 22,
        "trafficDelay": 5
      }
    }
  ],
  "alternativeOptions": [
    {
      "scenario": "If Juan is delayed by 30 minutes",
      "tradeoffs": "Assign to Maria Santos instead (+2.1km distance, +8min delivery time)"
    }
  ],
  "reasoning": "Prioritized shipments with urgent time windows first. Balanced workload to avoid driver burnout...",
  "tokensUsed": 1250
}
```

Return valid JSON matching the AutoDispatchOutput schema.
```

#### 5.2.2 Fraud Detection Flow

```typescript
// ai/flows/fraudDetection.ts
import { ai } from '../genkit.config';
import { z } from 'zod';

const FraudDetectionInput = z.object({
  driverId: z.string(),
  recentGPSLogs: z.array(z.object({
    lat: z.number(),
    lng: z.number(),
    timestamp: z.number(),
    isMockLocation: z.boolean(),
    speed: z.optional(z.number()),
  })),
  currentShipment: z.optional(z.object({
    id: z.string(),
    deliveryLocation: z.object({ lat: z.number(), lng: z.number() }),
  })),
});

const FraudDetectionOutput = z.object({
  isFraudulent: z.boolean(),
  fraudType: z.optional(z.enum([
    'teleportation',
    'vpn_detected',
    'mock_location',
    'geofence_violation',
    'route_deviation',
    'speed_anomaly'
  ])),
  confidence: z.number(),
  evidence: z.array(z.string()),
  recommendedAction: z.string(),
});

export const fraudDetectionFlow = ai.defineFlow(
  {
    name: 'fraudDetectionFlow',
    inputSchema: FraudDetectionInput,
    outputSchema: FraudDetectionOutput,
  },
  async (input) => {
    // Check for teleportation (physically impossible movement)
    const teleportationCheck = detectTeleportation(input.recentGPSLogs);
    
    // Check for mock location flags
    const mockLocationCount = input.recentGPSLogs.filter(log => log.isMockLocation).length;
    
    // If obvious fraud detected, return immediately
    if (teleportationCheck.detected || mockLocationCount > 2) {
      return {
        isFraudulent: true,
        fraudType: teleportationCheck.detected ? 'teleportation' : 'mock_location',
        confidence: 0.98,
        evidence: [
          teleportationCheck.evidence || `${mockLocationCount} mock location pings detected`,
        ],
        recommendedAction: "Block driver's route start and alert manager immediately",
      };
    }
    
    // For subtle anomalies, use AI analysis
    const prompt = ai.prompt('fraud-classifier');
    const result = await prompt({
      gpsLogs: JSON.stringify(input.recentGPSLogs),
      shipmentLocation: input.currentShipment 
        ? JSON.stringify(input.currentShipment.deliveryLocation)
        : "N/A",
    });
    
    return result.output;
  }
);

function detectTeleportation(logs: any[]) {
  for (let i = 1; i < logs.length; i++) {
    const prev = logs[i - 1];
    const curr = logs[i];
    
    const distance = haversineDistance(
      prev.lat, prev.lng,
      curr.lat, curr.lng
    );
    
    const timeDiff = (curr.timestamp - prev.timestamp) / 1000; // seconds
    const speed = (distance / timeDiff) * 3.6; // km/h
    
    // If speed exceeds 200 km/h (impossible for delivery vehicles)
    if (speed > 200) {
      return {
        detected: true,
        evidence: `Impossible speed detected: ${speed.toFixed(0)} km/h between ${new Date(prev.timestamp).toLocaleTimeString()} and ${new Date(curr.timestamp).toLocaleTimeString()}`,
      };
    }
  }
  
  return { detected: false };
}
```

#### 5.2.3 Predictive Maintenance Flow

```typescript
// ai/flows/predictiveMaintenance.ts
import { ai } from '../genkit.config';
import { z } from 'zod';

const MaintenanceInput = z.object({
  vehicleId: z.string(),
  currentMileage: z.number(),
  lastServiceDate: z.string(),
  diagnosticCodes: z.array(z.string()).optional(),
  recentIssues: z.array(z.string()).optional(),
});

const MaintenanceOutput = z.object({
  maintenanceNeeded: z.boolean(),
  urgency: z.enum(['critical', 'high', 'medium', 'low']),
  daysUntilDue: z.number(),
  recommendations: z.array(z.object({
    service: z.string(),
    reason: z.string(),
    estimatedCost: z.number(),
    priority: z.number(),
  })),
  warningSignals: z.array(z.string()),
  reasoning: z.string(),
});

export const predictiveMaintenanceFlow = ai.defineFlow(
  {
    name: 'predictiveMaintenanceFlow',
    inputSchema: MaintenanceInput,
    outputSchema: MaintenanceOutput,
    
    // Enable RAG for vehicle maintenance knowledge
    retriever: 'vehicle-maintenance-kb',
  },
  async (input) => {
    // Retrieve relevant maintenance documentation
    const relevantDocs = await ai.retrieve('vehicle-maintenance-kb', {
      query: `Maintenance for vehicle after ${input.currentMileage}km, diagnostic codes: ${input.diagnosticCodes?.join(', ')}`,
      topK: 5,
      filter: { vehicleType: await getVehicleType(input.vehicleId) },
    });
    
    const prompt = ai.prompt('maintenance-analyzer');
    const result = await prompt({
      vehicleId: input.vehicleId,
      mileage: input.currentMileage.toString(),
      lastService: input.lastServiceDate,
      diagnosticCodes: input.diagnosticCodes?.join(', ') || 'None',
      recentIssues: input.recentIssues?.join(', ') || 'None',
      knowledgeBase: relevantDocs.map(doc => doc.content).join('\n\n'),
    });
    
    return result.output;
  }
);
```

#### 5.2.4 Manager Assistant (Conversational AI)

```typescript
// ai/flows/managerAssistant.ts
import { ai } from '../genkit.config';
import { z } from 'zod';

const AssistantInput = z.object({
  managerId: z.string(),
  companyId: z.string(),
  message: z.string(),
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
  })).optional(),
});

const AssistantOutput = z.object({
  response: z.string(),
  suggestedActions: z.array(z.object({
    label: z.string(),
    action: z.string(), // "view_driver", "assign_shipment", etc.
    payload: z.any(),
  })).optional(),
  dataVisualization: z.optional(z.object({
    type: z.enum(['table', 'map', 'chart']),
    data: z.any(),
  })),
});

export const managerAssistantFlow = ai.defineFlow(
  {
    name: 'managerAssistantFlow',
    inputSchema: AssistantInput,
    outputSchema: AssistantOutput,
    streamSchema: z.string(), // Enable streaming
  },
  async (input, { sendChunk }) => {
    // Build conversation context
    const systemPrompt = `You are an AI assistant for fleet managers using NEXUS. You have access to real-time fleet data and can answer questions about drivers, shipments, vehicles, and operations. Be concise and actionable.`;
    
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...(input.conversationHistory || []),
      { role: 'user' as const, content: input.message },
    ];
    
    // Generate response with tool access
    const { text, stream } = await ai.generate({
      model: 'gemini-2.0-flash',
      prompt: messages,
      tools: [
        'getActiveDrivers',
        'getUnassignedShipments',
        'getDriverPerformance',
        'getExceptionsByType',
        'calculateRouteDistance',
      ],
      config: {
        temperature: 0.7,
      },
      onChunk: (chunk) => sendChunk(chunk.text),
    });
    
    // Parse tool calls into suggested actions
    const suggestedActions = parseToolCallsToActions(text);
    
    return {
      response: text,
      suggestedActions,
    };
  }
);
```

### 5.3 Genkit Tools (Convex Data Bridge)

```typescript
// ai/tools/convexTools.ts
import { ai } from '../genkit.config';
import { z } from 'zod';

export const getUnassignedShipments = ai.defineTool(
  {
    name: 'getUnassignedShipments',
    description: 'Retrieves all shipments with status "pending" that need driver assignment',
    inputSchema: z.object({
      companyId: z.string(),
    }),
    outputSchema: z.array(z.object({
      id: z.string(),
      customerId: z.string(),
      customerName: z.string(),
      priority: z.string(),
      deliveryLocation: z.object({ lat: z.number(), lng: z.number() }),
      deliveryAddress: z.string(),
      timeWindow: z.object({ start: z.string(), end: z.string() }),
      packageWeight: z.number(),
    })),
  },
  async ({ companyId }, context) => {
    const shipments = await context.runQuery('shipments:listPending', { 
      companyId 
    });
    
    return shipments.map(s => ({
      id: s._id,
      customerId: s.customerId,
      customerName: s.customer.name,
      priority: s.priority,
      deliveryLocation: s.delivery.coordinates,
      deliveryAddress: s.delivery.address,
      timeWindow: {
        start: new Date(s.delivery.timeWindow.start).toLocaleTimeString(),
        end: new Date(s.delivery.timeWindow.end).toLocaleTimeString(),
      },
      packageWeight: s.package.weight,
    }));
  }
);

export const getActiveDrivers = ai.defineTool(
  {
    name: 'getActiveDrivers',
    description: 'Retrieves drivers currently available for assignment with their real-time GPS locations',
    inputSchema: z.object({
      companyId: z.string(),
    }),
    outputSchema: z.array(z.object({
      id: z.string(),
      name: z.string(),
      phone: z.string(),
      vehicleType: z.string(),
      currentLocation: z.object({ lat: z.number(), lng: z.number() }),
      status: z.string(),
      availableCapacity: z.object({
        weight: z.number(),
        parcels: z.number(),
      }),
      performanceScore: z.number(),
    })),
  },
  async ({ companyId }, context) => {
    const drivers = await context.runQuery('drivers:listActive', { 
      companyId 
    });
    
    return drivers.map(d => ({
      id: d._id,
      name: d.name,
      phone: d.phone,
      vehicleType: d.vehicle.type,
      currentLocation: d.currentLocation,
      status: d.status,
      availableCapacity: {
        weight: d.vehicle.capacity.weight - d.currentLoad.weight,
        parcels: d.vehicle.capacity.parcels - d.currentLoad.parcels,
      },
      performanceScore: d.performanceMetrics.completionRate,
    }));
  }
);

export const calculateRouteDistance = ai.defineTool(
  {
    name: 'calculateRouteDistance',
    description: 'Calculates driving distance and time between two coordinates using OpenRouteService',
    inputSchema: z.object({
      start: z.object({ lat: z.number(), lng: z.number() }),
      end: z.object({ lat: z.number(), lng: z.number() }),
    }),
    outputSchema: z.object({
      distance: z.number(), // meters
      duration: z.number(), // minutes
      trafficDelay: z.number(), // minutes
    }),
  },
  async ({ start, end }) => {
    const response = await fetch('https://api.openrouteservice.org/v2/directions/driving-car', {
      method: 'POST',
      headers: {
        'Authorization': process.env.OPENROUTE_API_KEY!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        coordinates: [[start.lng, start.lat], [end.lng, end.lat]],
      }),
    });
    
    const data = await response.json();
    const route = data.routes[0];
    
    return {
      distance: route.summary.distance,
      duration: Math.round(route.summary.duration / 60),
      trafficDelay: 0, // TODO: Integrate real-time traffic API
    };
  }
);

export const checkGeofenceViolation = ai.defineTool(
  {
    name: 'checkGeofenceViolation',
    description: 'Checks if a GPS coordinate is within acceptable distance of a delivery location',
    inputSchema: z.object({
      currentLocation: z.object({ lat: z.number(), lng: z.number() }),
      deliveryLocation: z.object({ lat: z.number(), lng: z.number() }),
      tolerance: z.number().default(100), // meters
    }),
    outputSchema: z.object({
      isViolation: z.boolean(),
      distance: z.number(),
      message: z.string(),
    }),
  },
  async ({ currentLocation, deliveryLocation, tolerance }) => {
    const distance = haversineDistance(
      currentLocation.lat, currentLocation.lng,
      deliveryLocation.lat, deliveryLocation.lng
    );
    
    const isViolation = distance > tolerance;
    
    return {
      isViolation,
      distance,
      message: isViolation 
        ? `Location is ${distance.toFixed(0)}m away from delivery point (>${tolerance}m threshold)`
        : 'Within acceptable range',
    };
  }
);
```

---

## 6. Mobile Applications

> **Note:** NEXUS is now a **single mobile application** (`apps/nexus/`) with role-based UI. The same app serves both managers and drivers, displaying different screens based on the user's role in the Convex `users` table.

### 6.1 Unified NEXUS App Architecture

```
apps/nexus/ (React Native + Expo)
│
├── src/
│   ├── navigation/
│   │   ├── AppNavigator.tsx          // Role-based router (KEY FILE)
│   │   ├── ManagerStack.tsx          // Admin/Manager navigation
│   │   ├── DriverStack.tsx           // Driver navigation
│   │   └── AuthStack.tsx             // Shared auth (SignIn, SignUp)
│   │
│   ├── screens/
│   │   ├── auth/                    // Shared authentication
│   │   │   ├── SignInScreen.tsx
│   │   │   └── SignUpScreen.tsx
│   │   │
│   │   ├── manager/                 // 8 admin/manager-only screens
│   │   │   ├── DashboardScreen.tsx       // KPI overview, active routes
│   │   │   ├── LiveMapScreen.tsx         // Real-time driver tracking
│   │   │   ├── ExceptionCenterScreen.tsx // Fraud alerts, failed deliveries
│   │   │   ├── AICommandScreen.tsx       // Conversational assistant
│   │   │   ├── ShipmentListScreen.tsx    // Create, assign, track shipments
│   │   │   ├── ShipmentNewScreen.tsx     // Create new shipments
│   │   │   ├── SettingsScreen.tsx        // Admin: AI Config, API Keys
│   │   │   └── AuditLogViewerScreen.tsx   // Compliance audit trail
│   │   │
│   │   ├── driver/                  // 4 driver-only screens
│   │   │   ├── RouteScreen.tsx           // Turn-by-turn navigation
│   │   │   ├── ChecklistScreen.tsx       // Pre-route vehicle inspection
│   │   │   ├── HistoryScreen.tsx         // Completed deliveries
│   │   │   └── PODCaptureScreen.tsx      // Photo + signature capture
│   │   │
│   │   └── shared/                  // Shared across roles
│   │
│   ├── components/                  // Shared UI components
│   │   ├── DriverPin.tsx                // Animated map marker
│   │   ├── AIRecommendationCard.tsx     // Dispatch suggestion UI
│   │   ├── ExceptionCard.tsx            // Alert with severity badge
│   │   ├── ChatMessage.tsx              // Assistant conversation bubble
│   │   ├── ShipmentCard.tsx             // Swipeable shipment list
│   │   ├── DeliveryCard.tsx             // Next stop summary
│   │   ├── PhotoCapture.tsx             // Camera interface
│   │   └── SignaturePad.tsx             // Signature canvas
│   │
│   ├── hooks/                       // Role-specific and shared hooks
│   │   ├── useUserRole.ts              // Fetch role from Convex
│   │   ├── useConvexQuery.ts            // Reactive subscriptions
│   │   ├── useAIWorkflow.ts             // Trigger Genkit flows
│   │   ├── useNotifications.ts          // Push notifications
│   │   ├── useGPSTracking.ts           // Background location (driver)
│   │   ├── useFraudDetection.ts        // VPN/mock checks (driver)
│   │   └── useOfflinePOD.ts             // Queue POD for sync
│   │
│   └── services/
│       ├── convexClient.ts             // Convex initialization
│       ├── authService.ts              // Clerk integration
│       └── mapService.ts               // Mapbox/Google Maps wrapper
```

### 6.2 Role-Based Navigation Flow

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

### 6.3 Features by Role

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

### 6.4 Manager Role Features

**Live Operations Map**
- Real-time driver pins updating via `useConvexQuery('drivers:listActive')`
- "Pulse" animation for moving vehicles
- Tap driver pin → bottom sheet with call/message/view route actions
- Route overlay showing planned vs. actual path with deviation highlighting

**Exception Center**
- Inbox-style feed of fraud alerts and operational issues
- Color-coded severity (red=critical, orange=high, yellow=medium)
- Swipe right to acknowledge, left to escalate
- Push notification bypass for critical fraud alerts

**AI Command Center**
- Chat interface with streaming responses (`managerAssistantFlow`)
- Quick action buttons: "Auto-assign orders", "Check fleet status", "Analyze performance"
- Suggested actions appear as tappable chips (e.g., "View Driver Juan's location")
- Voice input support for hands-free operation

**Shipment Management**
- Searchable/filterable list with status badges
- Pull-to-refresh triggers AI auto-dispatch
- Drag shipment onto driver card to manually assign
- Tap "AI Suggest" button → 3 ranked driver recommendations appear

### 6.5 Driver Role Features

**Route Navigation**
- Turn-by-turn directions with offline map tiles
- ETA updates in real-time based on traffic
- "Next Stop" card shows customer name, address, package details
- "Mark as Delivered" button triggers POD capture

**Proof of Delivery Capture**
- Camera opens with geofence validation overlay
- If >100m from delivery location, red warning appears: "You are not at the delivery location. Proceed anyway?"
- Signature pad for customer sign-off
- Upload queued for sync when offline

**Fraud Prevention**
- VPN detection runs on app launch → blocks route start if detected
- Mock location check every 30 seconds during route
- If fraud detected mid-route, route paused + manager alerted via push

**Offline Mode**
- Route data cached at route start
- POD photos stored locally with metadata
- Background sync attempts every 60 seconds when connection available
- "Pending Sync" badge shows number of queued PODs

---

## 7. Observability & Monitoring

### 7.1 Firebase Genkit Monitoring Dashboard

**Metrics Tracked**
- **Flow Latency**: P50, P95, P99 response times per AI workflow
- **Token Usage**: Input/output tokens per flow invocation
- **Cost Tracking**: USD spent per flow, per company, per day
- **Error Rate**: Failed AI calls with error categorization
- **Tool Call Success**: Individual tool (Convex query/mutation) success rates

**Trace Inspector**
- Step-by-step execution view for each AI workflow
- Timing breakdown: Tool calls, LLM inference, Convex queries
- Input/output inspection (with PII redaction)
- Error stack traces for debugging

**Alerting Rules**
```typescript
// Firebase Alerting Configuration
{
  alerts: [
    {
      name: "High AI Latency",
      condition: "autoDispatchFlow P95 latency > 5 seconds",
      action: "Email engineering@nexus.com",
    },
    {
      name: "Token Budget Exceeded",
      condition: "Daily token usage > 90% of company budget",
      action: "Throttle AI calls + notify account manager",
    },
    {
      name: "Fraud Detection Spike",
      condition: "fraudDetectionFlow detections > 10/hour",
      action: "Push notification to all managers",
    },
  ]
}
```

### 7.2 Audit Trail for Compliance

**Philippines Data Privacy Act Requirements**
- All AI decisions logged with immutable `audit_logs` records
- Retention: 2 years minimum
- Exportable as CSV/JSON for regulatory audits
- User consent tracking for data processing

**Audit Log Structure**
```typescript
{
  companyId: "comp_123",
  userId: "usr_456",
  userRole: "manager",
  action: "ai.dispatch.approved",
  entityType: "shipment",
  entityId: "ship_789",
  changes: {
    before: { driverId: null },
    after: { driverId: "drv_101", assignedByAI: true },
  },
  metadata: {
    aiWorkflowRunId: "run_202",
    aiConfidence: 0.89,
    modelUsed: "gemini-2.0-flash",
  },
  ipAddress: "203.0.113.45",
  timestamp: 1738012800000,
}
```

---

## 8. Deployment & DevOps

### 8.1 Environment Setup

```bash
# Project Structure
nexus-02/
├── apps/
│   └── nexus/                  # Unified NEXUS App (Expo React Native)
│       ├── src/
│       │   ├── navigation/    # Role-based navigation
│       │   ├── screens/       # Auth, Manager, Driver screens
│       │   ├── components/    # Shared UI
│       │   └── hooks/         # Shared hooks
│
├── ai/                         # Genkit AI Module
│   ├── genkit.config.ts
│   ├── flows/
│   ├── tools/
│   └── prompts/
│
├── convex/                     # Backend
│   ├── schema.ts
│   ├── queries/
│   ├── mutations/
│   └── actions/
│
├── firebase/
│   ├── firestore.rules        # RAG document security
│   └── storage.rules          # File upload rules
│
└── docs/
    ├── API.md
    ├── DEPLOYMENT_GUIDE.md
    └── GENKIT_GUIDE.md

# Legacy (retained for reference)
├── apps/manager/              # Legacy Manager app
└── apps/driver/               # Legacy Driver app
```

**Environment Variables**

```bash
# .env (Convex)
CONVEX_DEPLOYMENT=prod:nexus-fleet
CLERK_ISSUER_URL=https://clerk.nexus.com
CLERK_WEBHOOK_SECRET=whsec_xxxxx

# AI Configuration
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXX
OPENAI_API_KEY=sk-xxxxx (optional)

# External Services
OPENROUTE_API_KEY=5b3ce3597851110001cf6248xxxxx
FIREBASE_PROJECT_ID=nexus-fleet-prod

# Feature Flags
ENABLE_AI_AUTO_DISPATCH=true
ENABLE_FRAUD_DETECTION=true
ENABLE_GENKIT_TRACING=true
```

### 8.2 Deployment Pipeline

```yaml
# .github/workflows/deploy.yml
name: Deploy NEXUS

on:
  push:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Deploy Convex Functions
        run: |
          npx convex deploy --prod

      - name: Run Genkit Tests
        run: |
          npm run test:genkit

      - name: Deploy Firebase (RAG & Storage)
        run: |
          firebase deploy --only firestore,storage

  deploy-mobile:
    runs-on: ubuntu-latest
    steps:
      - name: Build NEXUS App (EAS) - Single app for all users
        run: |
          cd apps/nexus
          eas build --platform all --profile production
          eas submit --platform all
```

### 8.3 Genkit Developer UI Workflow

```bash
# Local Development Flow

# Terminal 1: Start Convex dev server
npx convex dev

# Terminal 2: Start Genkit Developer UI
genkit start -- npx tsx ai/flows/autoDispatch.ts

# Terminal 3: Run mobile app (single app)
cd apps/nexus && npx expo start
```

**Genkit Developer UI Features**
- **Flow Playground**: Test AI workflows with mock data
- **Prompt Editor**: Modify DotPrompt templates and see live results
- **Trace Inspector**: Debug tool calls and LLM responses
- **Model Comparison**: A/B test Gemini vs. GPT for same task
- **Cost Estimator**: Preview token usage before deploying

---

## 9. Security & Compliance

### 9.1 Authentication & Authorization

**Clerk Integration**
```typescript
// convex/auth.ts
import { ConvexHttpClient } from "convex/browser";
import { useAuth } from "@clerk/clerk-expo";

export function useConvexAuth() {
  const { getToken } = useAuth();
  
  const client = new ConvexHttpClient(process.env.CONVEX_URL!, {
    auth: async () => {
      const token = await getToken({ template: "convex" });
      return token ?? undefined;
    },
  });
  
  return client;
}
```

**RBAC Implementation**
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

// Usage in Convex Action
export default action(async (ctx, args) => {
  await requireRole(ctx, ['manager', 'admin']); // Blocks drivers from accessing
  
  return await autoDispatchFlow(args);
});
```

### 9.2 Data Privacy

**PII Redaction in AI Workflows**
```typescript
// convex/ai/middleware/privacy.ts
export function redactPII(input: any): any {
  return {
    ...input,
    driverPhone: "***-***-" + input.driverPhone.slice(-4),
    customerPhone: "***-***-" + input.customerPhone.slice(-4),
    customerAddress: input.customerAddress.split(',')[0] + ", ****", // Keep street only
  };
}

// Apply in Genkit flow
export const autoDispatchFlow = ai.defineFlow({
  middleware: [redactPII],
  // ...
});
```

**Consent Tracking**
```typescript
// convex/schema.ts (addition)
user_consents: defineTable({
  userId: v.string(),
  consentType: v.string(), // "ai_processing", "gps_tracking", "data_retention"
  granted: v.boolean(),
  timestamp: v.number(),
  ipAddress: v.string(),
}).index("by_user", ["userId"]),
```

### 9.3 AI Safety & Guardrails

**Input Validation**
```typescript
// Prevent prompt injection attacks
function sanitizeUserInput(input: string): string {
  return input
    .replace(/```/g, '') // Remove code blocks
    .replace(/\[SYSTEM\]/gi, '') // Remove system role attempts
    .trim()
    .slice(0, 2000); // Max 2000 chars
}
```

**Output Validation**
```typescript
// Ensure AI doesn't leak sensitive data
function validateAIOutput(output: any): boolean {
  const forbidden = ['api_key', 'password', 'secret', 'clerk_secret'];
  const outputStr = JSON.stringify(output).toLowerCase();
  
  return !forbidden.some(term => outputStr.includes(term));
}
```

---

## 10. Cost Management

### 10.1 AI Cost Structure

**Pricing Models (as of Jan 2025)**

| Model | Input Cost | Output Cost | Use Case |
|-------|-----------|-------------|----------|
| Gemini 2.0 Flash | $0.075 / 1M tokens | $0.30 / 1M tokens | High-volume dispatch, maintenance |
| Gemini 1.5 Pro | $1.25 / 1M tokens | $5.00 / 1M tokens | Complex reasoning (fraud detection) |
| GPT-4o Mini | $0.15 / 1M tokens | $0.60 / 1M tokens | Fallback model |

**Cost Projections**

| Company Size | Daily Dispatch Calls | Monthly Cost (Gemini Flash) |
|--------------|---------------------|----------------------------|
| 5 vehicles | ~50 | $3 |
| 20 vehicles | ~200 | $12 |
| 100 vehicles | ~1,000 | $60 |
| 500 vehicles | ~5,000 | $300 |

### 10.2 Cost Optimization Strategies

**1. Model Tiering**
```typescript
export function selectModel(companyTier: string, taskComplexity: string) {
  if (companyTier === 'free') {
    return 'googleai/gemini-2.0-flash'; // Cheap model only
  }
  
  if (taskComplexity === 'high' && companyTier === 'enterprise') {
    return 'googleai/gemini-1.5-pro'; // Use expensive model
  }
  
  return 'googleai/gemini-2.0-flash'; // Default
}
```

**2. Caching Strategy**
```typescript
// Cache AI recommendations for 5 minutes
const CACHE_TTL = 300000; // 5 minutes

export async function getCachedDispatchRecommendations(companyId: string) {
  const cached = await ctx.runQuery('ai_cache:get', { 
    key: `dispatch-${companyId}`,
  });
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.recommendations; // No AI call needed
  }
  
  // Cache miss, run AI workflow
  const fresh = await autoDispatchFlow({ companyId });
  await ctx.runMutation('ai_cache:set', {
    key: `dispatch-${companyId}`,
    value: fresh,
    timestamp: Date.now(),
  });
  
  return fresh;
}
```

**3. Rate Limiting**
```typescript
// Limit AI calls per company per hour
export async function rateLimitAICall(companyId: string, flowName: string) {
  const hourStart = Math.floor(Date.now() / 3600000) * 3600000;
  const key = `rate-limit:${companyId}:${flowName}:${hourStart}`;
  
  const count = await ctx.runQuery('rate_limits:get', { key });
  const company = await ctx.runQuery('companies:get', { id: companyId });
  
  const limit = company.aiConfig.monthlyBudget > 100 ? 500 : 100; // Adjust by tier
  
  if (count >= limit) {
    throw new Error('AI call rate limit exceeded. Upgrade plan or wait 1 hour.');
  }
  
  await ctx.runMutation('rate_limits:increment', { key });
}
```

**4. BYOK (Bring Your Own Key)**
```typescript
// Allow companies to use their own API keys
export async function getAPIKeyForCompany(companyId: string) {
  const company = await ctx.runQuery('companies:get', { id: companyId });
  
  if (company.aiConfig.bringOwnKey && company.aiConfig.customApiKey) {
    return company.aiConfig.customApiKey; // Use their key
  }
  
  return process.env.GEMINI_API_KEY; // Use shared key
}
```

---

## 11. Testing Strategy

### 11.1 Unit Testing Genkit Flows

```typescript
// ai/flows/__tests__/autoDispatch.test.ts
import { describe, it, expect, vi } from 'vitest';
import { autoDispatchFlow } from '../autoDispatch';

describe('Auto-Dispatch Flow', () => {
  it('should recommend 3 drivers for 3 pending shipments', async () => {
    // Mock Convex context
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
  
  it('should return empty array for zero shipments', async () => {
    const mockContext = {
      runQuery: vi.fn().mockResolvedValue([]), // No shipments
      runMutation: vi.fn(),
      traceId: 'test-trace-456',
      userId: 'test-user',
    };
    
    const result = await autoDispatchFlow(
      { companyId: 'comp_empty' },
      mockContext
    );
    
    expect(result.recommendations).toHaveLength(0);
  });
});
```

### 11.2 Integration Testing with Genkit Developer UI

**Test Scenarios**

1. **Auto-Dispatch Flow**
   - Input: 5 pending shipments, 3 active drivers
   - Expected: 3 recommendations with >0.8 confidence
   - Validate: Tool calls fetch real Convex data

2. **Fraud Detection Flow**
   - Input: GPS logs with 200 km/h speed
   - Expected: `isFraudulent: true`, `fraudType: "teleportation"`
   - Validate: Trace shows detection logic triggered

3. **Manager Assistant Flow**
   - Input: "Which drivers are behind schedule?"
   - Expected: Tool call to `getDriverPerformance` tool
   - Validate: Response includes driver names and delays

**Running Tests in Developer UI**
```bash
# Start Genkit UI with test fixtures
genkit start -- npx tsx ai/flows/autoDispatch.ts --test-mode

# Load test fixtures
# UI will show "Load Test Data" button
# Select scenario: "5 shipments, 3 drivers"
# Click "Run Flow"
# Inspect trace and validate output
```

### 11.3 E2E Testing (Detox)

```typescript
// manager-app/e2e/autoDispatch.test.ts
describe('AI Auto-Dispatch', () => {
  beforeAll(async () => {
    await device.launchApp();
    await login('manager@test.com', 'password');
  });
  
  it('should display AI recommendations when tapping "Auto-Assign"', async () => {
    await element(by.id('shipments-tab')).tap();
    await element(by.id('auto-assign-button')).tap();
    
    // Wait for AI workflow to complete
    await waitFor(element(by.id('ai-recommendations')))
      .toBeVisible()
      .withTimeout(5000);
    
    // Should show 3 recommendation cards
    await expect(element(by.id('recommendation-card-0'))).toBeVisible();
    await expect(element(by.id('recommendation-card-1'))).toBeVisible();
    await expect(element(by.id('recommendation-card-2'))).toBeVisible();
  });
  
  it('should approve AI recommendation and update shipment status', async () => {
    await element(by.id('approve-button-0')).tap();
    
    // Should see success toast
    await expect(element(by.text('Driver assigned successfully'))).toBeVisible();
    
    // Shipment status should update to "assigned"
    await expect(element(by.id('shipment-status')).text()).toEqual('Assigned');
  });
});
```

---

## 12. Migration & Launch Plan

### Phase 1: Foundation (Weeks 1-2)
- Set up Convex project with schema
- Install Genkit dependencies and configure Firebase
- Implement authentication with Clerk
- Build Manager App shell (navigation, screens)
- Build Driver App shell

**Deliverables:**
- ✅ Convex schema deployed
- ✅ Genkit configured with Firebase telemetry
- ✅ Both apps can authenticate and fetch static data

### Phase 2: Core Features (Weeks 3-6)
- Implement GPS tracking with fraud detection
- Build Live Map screen with reactive driver pins
- Implement POD capture with geofence validation
- Build shipment management (CRUD operations)
- Implement Exception Center with push notifications

**Deliverables:**
- ✅ Real-time GPS tracking functional
- ✅ Drivers can capture POD with offline queue
- ✅ Managers receive fraud alerts

### Phase 3: AI Workflows (Weeks 7-10)
- Implement `autoDispatchFlow` with DotPrompt
- Implement `fraudDetectionFlow` with anomaly detection
- Implement `managerAssistantFlow` with tool calling
- Build AI Command Center UI in Manager App
- Set up OpenTelemetry tracing in Firebase

**Deliverables:**
- ✅ Auto-dispatch generates 3 ranked recommendations
- ✅ Fraud detection blocks route start for VPN/mock locations
- ✅ Manager can chat with AI assistant
- ✅ All AI workflows visible in Firebase console

### Phase 4: Production Readiness (Weeks 11-12)
- Implement cost tracking and rate limiting
- Build admin panel for API key management (future)
- Complete E2E testing suite
- Load testing (500 concurrent drivers)
- Security audit (penetration testing)

**Deliverables:**
- ✅ Cost alerts trigger at 90% budget
- ✅ System passes load test (1000 req/s)
- ✅ All audit logs exportable as CSV

### Phase 5: Pilot Launch (Week 13)
- Deploy to 3 pilot companies (5 vehicles each)
- Monitor AI workflow performance for 2 weeks
- Gather user feedback on AI recommendations
- Tune DotPrompt templates based on acceptance rates

**Success Metrics:**
- 80%+ AI recommendation acceptance rate
- <3 second average AI response time
- <5 fraud incidents detected per company per week
- 95%+ driver app uptime

### Phase 6: General Availability (Week 15)
- Open signups for new companies
- Launch marketing website
- Publish API documentation
- Offer BYOK option for enterprise tier

---

## 13. Phase 2: Customer-Facing Features (Future)

### 13.1 Overview

Phase 2 extends NEXUS from an internal fleet management tool to a customer-facing platform, enabling B2B clients to provide shipment visibility to their end customers.

### 13.2 Feature: Public Tracking API

#### Use Cases
- **End Customers**: Track package status via tracking number (e.g., `NXS-123456789`)
- **B2B Clients**: Embed tracking widget in their own websites/apps
- **E-commerce Integration**: Platform partners can query shipment status via API key

#### API Design

```typescript
// Public endpoint (no authentication required)
GET /api/v1/track/:trackingNumber

// Response (limited, public-safe data)
interface TrackingResponse {
  trackingNumber: string;
  status: 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'failed' | 'cancelled';
  statusDescription: string; // Human-readable, Tagalog + English
  estimatedDelivery: string | null; // ISO timestamp
  currentLocation: {
    city: string;
    province: string;
    // Precise coordinates NOT exposed (privacy)
  } | null;
  timeline: Array<{
    status: string;
    timestamp: number;
    description: string;
  }>;
  deliveredAt: number | null;
  proofOfDelivery: {
    photoUrl: string | null; // Signed URL, expires in 1 hour
    signature: boolean; // true if captured
  } | null;
}
```

#### Security Considerations
- **Rate Limiting**: 100 requests/minute per IP
- **Data Scoping**: Only expose non-sensitive information
- **No PII**: Customer names, phone numbers, exact addresses NOT returned
- **Signed URLs**: POD photos expire after 1 hour
- **CORS**: Restrict to known domains for embedding

#### Alternative: API Key Authentication (B2B)

```typescript
// For e-commerce platforms (Shopify, Lazada integrations)
GET /api/v1/shipments/:trackingNumber
Headers: Authorization: Bearer <api_key>

// Response includes additional fields:
interface B2BTrackingResponse extends TrackingResponse {
  customerName: string;
  deliveryAddress: string;
  customerPhone: string; // Last 4 digits only
  items: Array<{
    description: string;
    weight: number;
  }>;
}
```

### 13.3 Feature: Customer Tracking Widget

```html
<!-- Embeddable widget for B2B clients -->
<script src="https://track.nexusfleet.com/widget.js" data-tracking-number="NXS-123456789"></script>
<div id="nexus-tracking-widget"></div>
```

**Widget Features:**
- Real-time status updates (polls every 30 seconds)
- Branded with company logo (configurable)
- Tagalog + English language toggle
- Mobile-responsive design
- No authentication required for end customers

### 13.4 Database Schema Changes

```typescript
// Add to convex/schema.ts

tracking_tokens: defineTable({
  shipmentId: v.id("shipments"),
  token: v.string(), // UUID, public-facing tracking ID
  expiresAt: v.number(), // Optional: for time-limited tracking
  createdAt: v.number(),
})
  .index("by_token", ["token"])
  .index("by_shipment", ["shipmentId"]),

api_keys: defineTable({
  companyId: v.id("companies"),
  name: v.string(), // e.g., "Shopify Integration"
  keyHash: v.string(), // SHA-256 hash of API key
  scopes: v.array(v.string()), // ["read:tracking", "read:shipments"]
  lastUsed: v.optional(v.number()),
  expiresAt: v.optional(v.number()),
  createdBy: v.string(),
  createdAt: v.number(),
  revokedAt: v.optional(v.number()),
})
  .index("by_company", ["companyId"])
  .index("by_key_hash", ["keyHash"]),
```

### 13.5 Implementation Roadmap

| Sprint | Tasks |
|--------|-------|
| **Sprint 1** | - Add `tracking_tokens` table<br>- Generate tracking tokens on shipment creation<br>- Create public `/api/v1/track/:token` endpoint |
| **Sprint 2** | - Implement `api_keys` table<br>- Build API key management UI (Manager App)<br>- Add rate limiting middleware |
| **Sprint 3** | - Create tracking widget JavaScript<br>- Build widget customization options<br>- Add CORS configuration |
| **Sprint 4** | - Documentation for API consumers<br>- Partner integration guides<br>- Production deployment |

### 13.6 Success Metrics

| Metric | Target |
|--------|--------|
| API Response Time | <200ms (p95) |
| Tracking Widget Load Time | <1 second |
| API Uptime | 99.9% |
| Daily Tracking Queries | 10,000+ (per 100 drivers) |

---

## 14. Open Questions & Decisions

| Question | Options | Decision | Rationale |
|----------|---------|----------|-----------|
| Should we support offline AI workflows? | Yes (local LLM) / No (cloud only) | **No** | On-device inference too slow for dispatch decisions. Cache recommendations instead. |
| Which AI model for fraud detection? | Gemini Flash / Gemini Pro / Custom model | **Gemini Pro** | Fraud requires higher accuracy; cost justified by risk reduction. |
| Should Manager App have web version? | Yes / No (mobile-only) | **No** | Admin features (API keys, Cost) moved to Manager App Settings for total mobility. |
| How to handle conflicting AI recommendations? | Show all / Show top 1 / Manager veto | **Show top 3 + veto** | Managers need transparency but also override capability. |
| Should drivers see AI reasoning? | Yes / No | **No** | Keep driver UX simple; reasoning is for managers only. |

---

## 14. Appendix

### 14.1 Glossary

- **Genkit Flow**: An AI workflow (e.g., auto-dispatch) defined as a function with input/output schemas.
- **Genkit Tool**: A function callable by LLMs to access external data (Convex queries, APIs).
- **DotPrompt**: Genkit's template format for prompts (YAML + Handlebars).
- **RAG (Retrieval-Augmented Generation)**: AI technique to inject relevant documents into LLM context.
- **Teleportation**: Fraud pattern where GPS logs show physically impossible movement speed.
- **Geofence**: Virtual perimeter around delivery location (typically 100m radius).
- **POD (Proof of Delivery)**: Photo + signature captured by driver at delivery completion.

### 14.2 Tech Stack Summary

| Component | Technology | Version |
|-----------|-----------|---------|
| Mobile Framework | React Native (Expo) | 52.0 |
| Backend | Convex | Latest |
| AI Orchestration | Google Genkit | 1.25+ |
| AI Model (Primary) | Gemini 2.0 Flash | Latest |
| Authentication | Clerk | Latest |
| Mapping | OpenRouteService | v2 |
| Observability | Firebase + OpenTelemetry | Latest |
| Testing | Vitest + Detox | Latest |

### 14.3 License & Credits

- NEXUS Fleet Management Platform
- Copyright © 2025 NEXUS Technologies, Inc.
- Licensed under MIT License
- Built with Convex, Genkit, and Expo

---

## 15. Next Steps

**Immediate Actions (This Week)**
1. Set up Convex project: `npx convex init`
2. Install Genkit: `npm install genkit @genkit-ai/google-genai @genkit-ai/firebase`
3. Create Firebase project and enable APIs
4. Set up Clerk authentication
5. Initialize Expo project for unified NEXUS app: `cd apps/nexus && npm install`

**Week 1 Goals**
- Deploy Convex schema to dev environment
- Test Genkit Developer UI with sample flow
- Build shared authentication screens (SignIn, SignUp)
- Implement AppNavigator with role-based routing
- Implement basic GPS tracking for driver role

**Resources**
- [Convex Documentation](https://docs.convex.dev)
- [Genkit Documentation](https://firebase.google.com/docs/genkit)
- [Expo Documentation](https://docs.expo.dev)
- [Clerk Documentation](https://clerk.com/docs)

---

**Document Version:** 2.1
**Last Updated:** January 21, 2026
**Authors:** NEXUS Engineering Team
**Status:** Production Ready (Single App Architecture)