/**
 * NEXUS Fleet Management Platform
 *
 * Convex Schema Definition
 *
 * This file defines the complete data model for the NEXUS platform.
 * It includes 11 tables covering:
 * - Core Entities (companies, vehicles, drivers, customers)
 * - Operational Data (shipments, routes)
 * - GPS & Telemetry (gps_logs)
 * - AI & Exceptions (exceptions, ai_workflow_runs)
 * - Audit & Knowledge (audit_logs, knowledge_docs)
 *
 * @module convex/schema
 */

import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ===== CORE ENTITIES =====

  /**
   * Companies - Multi-tenant isolation
   * Each company has its own AI configuration and subscription tier
   */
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

  /**
   * Vehicles - Fleet assets
   * Tracks capacity, status, and maintenance schedule
   */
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

  /**
   * Drivers - Fleet operators
   * Links to Clerk user, tracks performance and location
   */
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

  /**
   * Users - System users (Admin, Manager, Driver)
   * Links Clerk identity to internal role and company
   */
  users: defineTable({
    clerkUserId: v.string(),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    role: v.string(), // "admin" | "manager" | "driver"
    companyId: v.id("companies"),
    createdAt: v.number(),
  })
    .index("by_clerk_id", ["clerkUserId"])
    .index("by_email", ["email"])
    .index("by_company", ["companyId"]),

  /**
   * Customers - Delivery recipients
   * Stores default address for quick lookups
   */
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

  /**
   * Shipments - Delivery orders
   * Core entity for tracking pickup, delivery, and POD
   */
  shipments: defineTable({
    companyId: v.id("companies"),
    customerId: v.id("customers"),
    driverId: v.optional(v.id("drivers")),
    status: v.string(),
    priority: v.string(),
    trackingNumber: v.string(),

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

    // Operational timestamps and metadata
    pickedUpAt: v.optional(v.number()),
    deliveredAt: v.optional(v.number()),
    failedAt: v.optional(v.number()),
    failureReason: v.optional(v.string()),
    statusMetadata: v.optional(v.record(v.string(), v.any())),

    createdAt: v.number(),
    updatedAt: v.number(),
    updatedBy: v.optional(v.string()),
  })
    .index("by_company", ["companyId"])
    .index("by_status", ["companyId", "status"])
    .index("by_driver", ["driverId", "status"])
    .index("by_tracking", ["trackingNumber"]),

  /**
   * Routes - Planned delivery routes
   * Links shipments to drivers with optimized ordering
   */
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

  /**
   * GPS Logs - Real-time location tracking
   * Includes fraud detection flags (mock location, VPN)
   */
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

  /**
   * Exceptions - Fraud alerts and operational anomalies
   * Tracks AI-detected issues with evidence and resolution
   */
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
    /**
     * Evidence metadata uses v.any() because:
     * - Fraud detection evidence is dynamic and unstructured
     * - Different fraud types produce different metadata structures
     * - AI analysis may generate arbitrary key-value pairs
     * - Examples: speed calculations, GPS coordinates, timestamps, confidence scores
     *
     * Security: This field is read-only after creation and only populated by server-side AI flows.
     * User input is never directly written to this field.
     */
    evidence: v.optional(v.object({
      gpsLogIds: v.optional(v.array(v.id("gps_logs"))),
      photoIds: v.optional(v.array(v.id("_storage"))),
      // Structured metadata with string keys and dynamic values (numbers, strings, booleans, nested objects)
      // This provides better type safety than v.any() while maintaining flexibility
      metadata: v.optional(v.record(v.string(), v.any())),
    })),

    resolvedBy: v.optional(v.string()),
    resolvedAt: v.optional(v.number()),
    resolution: v.optional(v.string()),

    createdAt: v.number(),
  })
    .index("by_company_resolved", ["companyId", "resolved"])
    .index("by_severity", ["companyId", "severity", "resolved"]),

  /**
   * AI Workflow Runs - Genkit execution logs
   * Tracks token usage, cost, latency for observability
   */
  ai_workflow_runs: defineTable({
    companyId: v.id("companies"),
    flowName: v.string(),

    /**
     * AI Workflow Input/Output use record types instead of bare any because:
     * - Genkit flows accept dynamic input schemas (different flows have different inputs)
     * - AI model outputs are unpredictable and may vary in structure
     * - Using v.record(v.string(), v.any()) ensures we always store valid objects
     *
     * Security: This field is read-only after creation and only populated by server-side AI flows.
     * User input is validated at the flow level using Zod schemas before being stored.
     */
    input: v.record(v.string(), v.any()),
    output: v.record(v.string(), v.any()),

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

  /**
   * Audit Logs - Immutable activity records
   * Tracks all user actions for compliance
   */
  audit_logs: defineTable({
    companyId: v.id("companies"),
    userId: v.string(),
    userRole: v.string(),

    action: v.string(),
    entityType: v.string(),
    entityId: v.string(),

    /**
     * Changes field uses v.any() for before/after states because:
     * - Different entity types have different schemas (shipments, drivers, routes, etc.)
     * - We need to store arbitrary entity state snapshots
     * - Maintaining a union type of all possible entity states is impractical
     *
     * Security: This field is read-only after creation and only populated by server-side mutations.
     * User input is never directly written to this field.
     */
    changes: v.optional(v.object({
      before: v.optional(v.record(v.string(), v.any())),
      after: v.optional(v.record(v.string(), v.any())),
    })),

    /**
     * Metadata uses v.any() for flexibility:
     * - Stores contextual information like request IDs, client version, etc.
     * - Different actions may require different metadata
     *
     * Security: This field is read-only after creation and only populated by server-side mutations.
     */
    metadata: v.optional(v.record(v.string(), v.any())),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),

    timestamp: v.number(),
  })
    .index("by_company_time", ["companyId", "timestamp"])
    .index("by_user", ["userId", "timestamp"]),

  // ===== MAINTENANCE REMINDERS =====

  /**
   * Maintenance Reminders - Predictive maintenance alerts
   * Generated by AI when vehicles require service
   */
  maintenance_reminders: defineTable({
    vehicleId: v.id("vehicles"),
    companyId: v.string(),
    urgency: v.string(), // immediate, week, month, quarter
    predictedIssues: v.array(v.string()),
    recommendations: v.array(v.string()),
    nextServiceDate: v.number(),
    status: v.string(), // pending, completed
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_vehicle", ["vehicleId"])
    .index("by_company_status", ["companyId", "status"]),

  // ===== RAG KNOWLEDGE BASE =====

  /**
   * Knowledge Docs - RAG document store
   * Stores embedded documents for AI retrieval
   */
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

  // ===== PUBLIC TRACKING (Phase 2) =====

  /**
   * Tracking Tokens - Public tracking tokens for customer-facing API
   * Maps public tracking tokens to shipments without exposing internal IDs
   *
   * Security: Tokens are cryptographically random and non-guessable.
   * The token serves as a proxy ID, preventing enumeration of shipments.
   */
  tracking_tokens: defineTable({
    shipmentId: v.id("shipments"),
    token: v.string(), // Public tracking token (e.g., NXS-XXXXXXXXX)
    companyId: v.id("companies"), // For multi-tenant queries
    active: v.boolean(), // Can be deactivated without deleting shipment
    expiresAt: v.optional(v.number()), // Optional expiration for temporary access
    createdAt: v.number(),
    lastAccessedAt: v.optional(v.number()), // Track usage for analytics
  })
    .index("by_token", ["token"])
    .index("by_shipment", ["shipmentId"])
    .index("by_company", ["companyId"]),

  /**
   * API Keys - B2B partner authentication
   * Allows external systems to access shipment data with proper authentication
   *
   * Security: Keys are hashed using bcrypt. Only the hashed value is stored.
   * The keyHash is used for validation; plaintext keys are never stored.
   */
  api_keys: defineTable({
    companyId: v.id("companies"),
    name: v.string(), // Human-readable name (e.g., "Shopify Integration")
    keyHash: v.string(), // bcrypt hash of the API key
    keyPrefix: v.string(), // First 8 chars for identification (e.g., "nx_live_...")
    scopes: v.array(v.string()), // ['read:tracking', 'read:shipments', 'write:shipments']
    active: v.boolean(),
    expiresAt: v.optional(v.number()),
    lastUsedAt: v.optional(v.number()),
    createdBy: v.string(), // User who created the key
    createdAt: v.number(),
  })
    .index("by_company", ["companyId"])
    .index("by_hash", ["keyHash"])
    .index("by_prefix", ["keyPrefix"]),
});
