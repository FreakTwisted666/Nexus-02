# NEXUS Backend - Technical Specification

## 1. Overview & Architecture
The NEXUS backend is built on **Convex** (for reactive data and serverless functions) and **Google Genkit** (for AI orchestration). It serves as the central nervous system for the fleet management platform, handling real-time data synchronization, AI workflow execution, and secure data storage.

### Core Technologies
*   **Runtime:** Convex (Serverless TypeScript)
*   **AI Engine:** Google Genkit (Gemini 2.0 Flash)
*   **Auth:** Clerk (JWT w/ RBAC)
*   **Database:** Convex Database (Reactive)
*   **Vector Search:** Convex Vector Index (for RAG)

---

## 2. Data Model (Schema)

### 2.1 Complete Schema Definition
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
      preferredModel: v.string(),
      monthlyBudget: v.number(),
      bringOwnKey: v.boolean(),
      customApiKey: v.optional(v.string()),
    }),
  }),

  vehicles: defineTable({
    companyId: v.id("companies"),
    plateNumber: v.string(),
    type: v.string(),
    capacity: v.object({
      weight: v.number(),
      volume: v.number(),
      parcels: v.number(),
    }),
    status: v.string(),
    mileage: v.number(),
    lastServiceDate: v.number(),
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
    status: v.string(),
    currentLocation: v.optional(v.object({
      lat: v.number(),
      lng: v.number(),
      timestamp: v.number(),
      accuracy: v.number(),
    })),
    performanceMetrics: v.object({
      completionRate: v.number(),
      avgDeliveryTime: v.number(),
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
    status: v.string(),
    priority: v.string(),
    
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
    
    podId: v.optional(v.id("_storage")),
    podSignature: v.optional(v.string()),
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
    status: v.string(),
    
    shipmentIds: v.array(v.id("shipments")),
    optimizedOrder: v.array(v.number()),
    
    plannedRoute: v.object({
      coordinates: v.array(v.object({ lat: v.number(), lng: v.number() })),
      distance: v.number(),
      estimatedDuration: v.number(),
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
    accuracy: v.number(),
    speed: v.optional(v.number()),
    heading: v.optional(v.number()),
    isMockLocation: v.boolean(),
    isVPNDetected: v.boolean(),
    batteryLevel: v.optional(v.number()),
  })
    .index("by_driver_time", ["driverId", "timestamp"])
    .index("by_timestamp", ["timestamp"]),

  // ===== AI & EXCEPTIONS =====
  exceptions: defineTable({
    companyId: v.id("companies"),
    type: v.string(),
    severity: v.string(),
    resolved: v.boolean(),
    
    relatedEntityType: v.string(),
    relatedEntityId: v.string(),
    
    detectedByAI: v.boolean(),
    aiConfidence: v.optional(v.number()),
    
    description: v.string(),
    evidence: v.optional(v.object({
      gpsLogIds: v.optional(v.array(v.id("gps_logs"))),
      photoIds: v.optional(v.array(v.id("_storage"))),
      metadata: v.any(),
    })),
    
    resolvedBy: v.optional(v.string()),
    resolvedAt: v.optional(v.number()),
    resolution: v.optional(v.string()),
    
    createdAt: v.number(),
  })
    .index("by_company_resolved", ["companyId", "resolved"])
    .index("by_severity", ["companyId", "severity", "resolved"]),

  // ===== AI WORKFLOWS (Genkit) =====
  ai_workflow_runs: defineTable({
    companyId: v.id("companies"),
    flowName: v.string(),
    
    input: v.any(),
    output: v.any(),
    
    model: v.string(),
    tokensUsed: v.object({
      input: v.number(),
      output: v.number(),
      total: v.number(),
    }),
    costUSD: v.number(),
    
    latencyMs: v.number(),
    status: v.string(),
    errorMessage: v.optional(v.string()),
    
    traceId: v.string(),
    
    triggeredBy: v.string(),
    timestamp: v.number(),
  })
    .index("by_company", ["companyId", "timestamp"])
    .index("by_flow", ["companyId", "flowName", "timestamp"]),

  // ===== AUDIT LOGS =====
  audit_logs: defineTable({
    companyId: v.id("companies"),
    userId: v.string(),
    userRole: v.string(),
    
    action: v.string(),
    entityType: v.string(),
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
    companyId: v.optional(v.id("companies")),
    category: v.string(),
    
    title: v.string(),
    content: v.string(),
    embedding: v.array(v.number()),
    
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

---

## 3. AI Workflows (Genkit)

### 3.1 Configuration
```typescript
// ai/genkit.config.ts
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';
import { firebase } from '@genkit-ai/firebase';

export const ai = genkit({
  plugins: [
    googleAI({ apiKey: process.env.GEMINI_API_KEY }),
    firebase({ projectId: process.env.FIREBASE_PROJECT_ID, enableTelemetry: true }),
  ],
  model: 'googleai/gemini-2.0-flash',
});
```

### 3.2 Key Flows
1.  **`autoDispatchFlow`**: Optimizes driver assignments based on location, traffic, and capacity.
2.  **`fraudDetectionFlow`**: Analyzes GPS logs for anomalies (teleportation, mock locations).
3.  **`predictiveMaintenanceFlow`**: Predicts vehicle service needs using RAG.
4.  **`managerAssistantFlow`**: Conversational agent for fleet queries.

### 3.3 Tools (Convex Bridge)
*   `getUnassignedShipments`
*   `getActiveDrivers`
*   `calculateRouteDistance` (OpenRouteService)
*   `checkGeofenceViolation`

---

## 4. Security & Authentication

### 4.1 Clerk Integration
```typescript
export function useConvexAuth() {
  const { getToken } = useAuth();
  // ...
}
```

### 4.2 Role-Based Access Control (RBAC)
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

---

## 5. Deployment
*   **Command:** `npx convex deploy --prod`
*   **Environment Variables:**
    *   `CONVEX_DEPLOYMENT`
    *   `CLERK_ISSUER_URL`
    *   `GEMINI_API_KEY`
    *   `OPENROUTE_API_KEY`
    *   `FIREBASE_PROJECT_ID`
