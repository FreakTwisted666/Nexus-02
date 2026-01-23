---
paths:
  - "convex/schema.ts"
  - "convex/**/*.ts"
---

# NEXUS Data Model (Convex Schema)

Complete schema is defined in `convex/schema.ts`. This document provides an overview of key tables and their relationships.

## Core Entities

### `companies`
Multi-tenant configuration with AI settings.

**Key Fields:**
- `name` - Company name
- `preferredModel` - AI model preference
- `monthlyBudget` - Monthly AI budget
- `bringOwnKey` - Boolean for custom API key
- `customApiKey` - Company's API key (if bringOwnKey)

### `vehicles`
Fleet inventory with capacity information.

**Key Fields:**
- `companyId` - Foreign key to companies
- `plateNumber` - Vehicle identifier
- `capacity` - Object with `weight`, `volume`, `parcels`
- `status` - Current vehicle status
- `lastMaintenanceDate` - For predictive maintenance

### `drivers`
Driver profiles with GPS and performance metrics.

**Key Fields:**
- `userId` - Foreign key to users
- `companyId` - Foreign key to companies
- `name` - Driver name
- `currentLocation` - Object with `latitude`, `longitude`
- `performance` - Object with `completionRate`, `avgDeliveryTime`, `fraudIncidents`

### `customers`
Delivery recipients with default addresses.

**Key Fields:**
- `companyId` - Foreign key to companies
- `name` - Customer name
- `phone` - Contact phone
- `defaultAddress` - Object with coordinates

## Operational Data

### `shipments`
Orders with pickup/delivery coordinates and package details.

**Key Fields:**
- `companyId` - Foreign key to companies
- `status` - Shipment status (pending, assigned, in_transit, delivered, failed)
- `pickupLocation` - Coordinates
- `deliveryLocation` - Coordinates
- `timeWindow` - Delivery time constraints
- `packageDetails` - Weight, dimensions, quantity
- `podData` - Proof of delivery (photo, signature, timestamp)
- `aiMetadata` - AI assignment info

### `routes`
Multi-stop routes with optimized order and GPS tracking.

**Key Fields:**
- `companyId` - Foreign key to companies
- `driverId` - Assigned driver
- `shipmentIds` - Array of shipment IDs in order
- `plannedRoute` - Planned GPS coordinates
- `actualRoute` - Actual GPS coordinates (tracking)

### `gps_logs`
High-frequency telemetry for fraud detection and tracking.

**Key Fields:**
- `driverId` - Foreign key to drivers
- `timestamp` - ISO timestamp
- `location` - Coordinates
- `accuracy` - GPS accuracy in meters
- `speed` - Speed in km/h
- `isMockLocation` - Boolean for mock location detection
- `isVPNDetected` - Boolean for VPN detection

## AI & Monitoring

### `exceptions`
Fraud alerts, geofence violations with severity.

**Key Fields:**
- `companyId` - Foreign key to companies
- `type` - Exception type (fraud, geofence, system)
- `severity` - low, medium, high, critical
- `aiConfidence` - AI confidence score
- `resolved` - Boolean resolution status

### `ai_workflow_runs`
Observability for AI workflows.

**Key Fields:**
- `companyId` - Foreign key to companies
- `flowName` - Name of the flow executed
- `input` - Flow input data
- `output` - Flow output data
- `model` - AI model used
- `tokensUsed` - Token usage object
- `costUSD` - Cost in USD
- `latencyMs` - Execution time
- `traceId` - OpenTelemetry trace ID

### `audit_logs`
Compliance trail for all actions.

**Key Fields:**
- `userId` - User who performed action
- `action` - Action performed
- `changes` - Object describing changes
- `metadata` - Additional context

## Knowledge Base

### `knowledge_docs`
RAG documents with vector embeddings for vehicle maintenance and traffic patterns.

**Key Fields:**
- `companyId` - Foreign key to companies
- `title` - Document title
- `content` - Document content
- `embedding` - Vector embedding (768 dimensions)
- `category` - Document category

## Important Indexes

| Index | Purpose |
|-------|---------|
| `drivers.by_company` | Query drivers by company |
| `drivers.by_status` | Query drivers by status |
| `shipments.by_company` | Query shipments by company |
| `shipments.by_status` | Query shipments by status |
| `shipments.by_driver` | Query driver's shipments |
| `gps_logs.by_driver_time` | Query GPS logs by driver and time range |
| `gps_logs.by_timestamp` | Query GPS logs by timestamp |
| `ai_workflow_runs.by_company` | Query AI runs by company |
| `ai_workflow_runs.by_flow` | Query AI runs by flow name |
| `knowledge_docs.by_embedding` | Vector similarity search |

## Schema Validation

**All Convex functions must use validators:**
```typescript
import { v } from 'convex/values';

export const myMutation = mutation({
  args: {
    companyId: v.id('companies'),
    name: v.string(),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Implementation
  },
});
```

## Multi-Tenancy Rule

**Every Convex function must scope data by company:**
```typescript
export default query(async (ctx, args) => {
  const identity = await ctx.auth.getUserIdentity();
  const company = await ctx.runQuery("companies:getByUser", { userId: identity.subject });
  return await ctx.runQuery("shipments:list", { companyId: company._id });
});
```
