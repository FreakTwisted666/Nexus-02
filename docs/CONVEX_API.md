# NEXUS Convex API Reference

Complete API documentation for the NEXUS Fleet Management Platform Convex backend.

**Last Updated:** 2025-01-19

---

## Table of Contents

- [Authentication & Authorization](#authentication--authorization)
- [Queries](#queries)
  - [Users](#users)
  - [Companies](#companies)
  - [Drivers](#drivers)
  - [Shipments](#shipments)
  - [Routes](#routes)
  - [Vehicles](#vehicles)
  - [Customers](#customers)
  - [GPS Logs](#gps-logs)
  - [Exceptions](#exceptions)
  - [Knowledge Docs](#knowledge-docs)
  - [Audit Logs](#audit-logs)
  - [Cost Tracking](#cost-tracking)
  - [Admin](#admin)
- [Mutations](#mutations)
  - [Companies](#companies-1)
  - [Shipments](#shipments-1)
  - [Routes](#routes-1)
  - [Vehicles](#vehicles-1)
  - [Customers](#customers-1)
  - [GPS Logs](#gps-logs-1)
  - [Exceptions](#exceptions-1)
  - [Audit Logs](#audit-logs-1)
  - [Knowledge Docs](#knowledge-docs-1)
  - [Maintenance Reminders](#maintenance-reminders)
  - [Cost Tracking](#cost-tracking-1)
- [Actions](#actions)
  - [AI Workflows](#ai-workflows)

---

## Authentication & Authorization

All Convex functions use Clerk JWT authentication via the `convex/lib/auth` module.

### Roles

| Role | Description | Permissions |
|------|-------------|-------------|
| `admin` | System administrator | Full access to all company data, system configuration, API keys, billing |
| `manager` | Fleet manager | Full read/write access to company operational data |
| `driver` | Field driver | Access only to own data, GPS logging, POD submission |

### Auth Functions

| Function | Description |
|----------|-------------|
| `requireRole(ctx, roles)` | Validates user has one of the allowed roles |
| `requireManager(ctx)` | Convenience function for manager/admin access |
| `requireDriver(ctx)` | Convenience function for driver-only access |
| `requireAdmin(ctx)` | Convenience function for admin-only access |
| `requireCompanyShipment(ctx, shipmentId)` | Validates shipment belongs to user's company |
| `canAccessDriverData(ctx, driverId)` | Validates access to driver-specific data |
| `createAuditLog(ctx, user, action, ...)` | Creates audit log entry |

---

## Queries

### Users

#### `users:get`

Retrieves a user by Clerk user ID.

**Location:** `convex/users/get.ts`

```typescript
args: {
  userId: string; // Clerk user ID
}
returns: User | null;
```

**Usage:**
```typescript
const user = await ctx.runQuery("users:get", {
  userId: "user_abc123"
});
```

#### `users:getProfile`

Retrieves user profile metadata including role.

**Location:** `convex/users/getProfile.ts`

```typescript
args: {
  userId: string; // Clerk user ID
}
returns: { userId: string; role: string; companyId: string } | null;
```

---

### Companies

#### `companies:get`

Get company by ID with full AI configuration.

**Location:** `convex/companies/get.ts`

```typescript
args: {
  companyId: Id<"companies">;
}
returns: {
  _id: Id<"companies">;
  name: string;
  aiConfig: {
    preferredModel: string;
    temperature: number;
    maxTokens: number;
    monthlyBudget: number;
    bringOwnKey: boolean;
    customApiKey?: string;
  };
  // ... other company fields
}
```

#### `companies:getByUserId`

Get company associated with a user ID.

**Location:** `convex/companies/getByUserId.ts`

```typescript
args: {
  userId: string; // Clerk user ID
}
returns: Company | null;
```

**Usage:**
```typescript
const company = await ctx.runQuery("companies:getByUserId", {
  userId: "user_abc123"
});
```

---

### Drivers

#### `drivers:get`

Retrieves a driver by ID.

**Location:** `convex/drivers/get.ts`

```typescript
args: {
  id: Id<"drivers">;
}
returns: Driver | null;
```

#### `drivers:getByUserId`

Retrieves a driver profile by Clerk user ID.

**Location:** `convex/drivers/getByUserId.ts`

```typescript
args: {
  userId: string; // Clerk user ID
}
returns: {
  _id: Id<"drivers">;
  name: string;
  phone: string;
  companyId: Id<"companies">;
  status: DriverStatus;
  // ... other driver fields
} | null;
```

#### `drivers:getActiveDrivers`

Alias for `drivers:listWithGPS`. Retrieves drivers with latest GPS location.

**Location:** `convex/drivers/getActiveDrivers.ts`

```typescript
args: {
  companyId: Id<"companies">;
  status?: string; // Optional status filter
}
returns: DriverWithGPS[];
```

#### `drivers:listByStatus`

Lists all drivers for a company filtered by status.

**Location:** `convex/drivers/listByStatus.ts`

```typescript
args: {
  companyId: Id<"companies">;
  status: "active" | "on_route" | "offline" | "suspended";
}
returns: Driver[];
```

**Auth:** Manager/Admin only

#### `drivers:listWithGPS`

Lists drivers with their latest GPS data for real-time tracking.

**Location:** `convex/drivers/listWithGPS.ts`

```typescript
args: {
  companyId: Id<"companies">;
  status?: string; // Optional status filter
}
returns: DriverWithGPS[];
```

**Returns:**
```typescript
interface DriverWithGPS {
  _id: string;
  name: string;
  phone: string;
  status: DriverStatus;
  vehicleType: string;
  currentLocation?: {
    lat: number;
    lng: number;
    timestamp: number;
    accuracy: number;
    speed?: number;
    heading?: number;
    isMockLocation?: boolean;
    isVPNDetected?: boolean;
  };
  performance: {
    completionRate: number;
    avgDeliveryTime: number;
    fraudIncidents: number;
  };
}
```

**Auth:** Manager/Admin only

---

### Shipments

#### `shipments:get`

Retrieves a shipment by ID.

**Location:** `convex/shipments/get.ts`

```typescript
args: {
  id: Id<"shipments">;
}
returns: Shipment | null;
```

#### `shipments:queries:getById`

Get a single shipment by ID with full details.

**Location:** `convex/shipments/queries/getById.ts`

```typescript
args: {
  id: Id<"shipments">;
}
returns: Shipment;
```

**Auth:** Driver (own shipments) or Manager/Admin (all company shipments)

#### `shipments:queries:getByDriver`

List shipments assigned to a specific driver.

**Location:** `convex/shipments/queries/getByDriver.ts`

```typescript
args: {
  driverId?: Id<"drivers">;
  status?: "pending" | "assigned" | "in_transit" | "delivered" | "failed" | "cancelled";
}
returns: Shipment[];
```

**Auth:** Driver (own data), Manager/Admin (all company data)

#### `shipments:queries:listByCompany`

List all shipments for a company with optional filtering.

**Location:** `convex/shipments/queries/listByCompany.ts`

```typescript
args: {
  status?: string;
  startDate?: number; // Unix timestamp
  endDate?: number; // Unix timestamp
  limit?: number; // Default: 50
}
returns: Shipment[];
```

**Auth:** Manager/Admin only

#### `shipments:queries:listByStatus`

List shipments filtered by delivery status.

**Location:** `convex/shipments/queries/listByStatus.ts`

```typescript
args: {
  status: "pending" | "assigned" | "in_transit" | "delivered" | "failed" | "cancelled";
  driverId?: Id<"drivers">; // For managers viewing specific driver
}
returns: Shipment[];
```

#### `shipments:queries:listPending`

List all pending (unassigned) shipments for AI auto-dispatch.

**Location:** `convex/shipments/queries/listPending.ts`

```typescript
args: {}
returns: Shipment[];
```

**Auth:** Manager/Admin only

---

### Routes

#### `routes:getByCompany:listByCompany`

List all routes for a company with optional status filter.

**Location:** `convex/routes/getByCompany.ts`

```typescript
args: {
  companyId: Id<"companies">;
  status?: "planned" | "active" | "completed" | "abandoned";
  limit?: number; // Default: 100
}
returns: Route[];
```

#### `routes:getByCompany:listActive`

Get all active routes for live map display.

**Location:** `convex/routes/getByCompany.ts`

```typescript
args: {
  companyId: Id<"companies">;
}
returns: Route[]; // With expanded driver info
```

#### `routes:getByCompany:getStats`

Get route statistics for dashboard.

**Location:** `convex/routes/getByCompany.ts`

```typescript
args: {
  companyId: Id<"companies">;
}
returns: {
  total: number;
  planned: number;
  active: number;
  completed: number;
  abandoned: number;
  todayActive: number;
  todayCompleted: number;
}
```

#### `routes:getByDriver:getActiveRoute`

Get the active route for a driver.

**Location:** `convex/routes/getByDriver.ts`

```typescript
args: {
  driverId: Id<"drivers">;
}
returns: Route | null;
```

#### `routes:getByDriver:listByDriver`

Get all routes for a driver with optional status filter.

**Location:** `convex/routes/getByDriver.ts`

```typescript
args: {
  driverId: Id<"drivers">;
  status?: "planned" | "active" | "completed" | "abandoned";
  limit?: number; // Default: 50
}
returns: Route[];
```

#### `routes:getByDriver:getWithShipments`

Get route with expanded shipment details.

**Location:** `convex/routes/getByDriver.ts`

```typescript
args: {
  id: Id<"routes">;
}
returns: {
  ...Route;
  shipments: Shipment[];
  driver: Driver;
  vehicle: Vehicle;
}
```

---

### Vehicles

#### `vehicles:get`

Retrieves a vehicle by ID.

**Location:** `convex/vehicles/get.ts`

```typescript
args: {
  id: Id<"vehicles">;
}
returns: Vehicle | null;
```

#### `vehicles:listByCompany`

Lists vehicles for a company with status filtering.

**Location:** `convex/vehicles/listByCompany.ts`

```typescript
args: {
  companyId: Id<"companies">;
  status?: string;
  limit?: number; // Default: 100
}
returns: Vehicle[];
```

**Returns:**
```typescript
{
  listByCompany: (args) => Vehicle[];
  getStats: (args) => {
    total: number;
    active: number;
    maintenance: number;
    idle: number;
    decommissioned: number;
  };
  listAvailable: (args) => Vehicle[]; // Active and unassigned
}
```

---

### Customers

#### `customers:get`

Get customer by ID.

**Location:** `convex/customers/get.ts`

```typescript
args: {
  id: Id<"customers">;
}
returns: Customer | null;
```

#### `customers:getByPhone`

Get customer by phone number for lookups.

**Location:** `convex/customers/get.ts`

```typescript
args: {
  companyId: Id<"companies">;
  phone: string;
}
returns: Customer | null;
```

#### `customers:listByCompany`

List all customers for a company with pagination and search.

**Location:** `convex/customers/listByCompany.ts`

```typescript
args: {
  companyId: Id<"companies">;
  limit?: number; // Default: 100
  search?: string; // Search in name, phone, address
}
returns: Customer[];
```

**Also exports:**
- `getCount`: Get customer count for a company

---

### GPS Logs

#### `gps_logs:getByDriver`

Retrieves GPS logs for a specific driver.

**Location:** `convex/gps_logs/getByDriver.ts`

```typescript
args: {
  driverId: Id<"drivers">;
  limit?: number; // Default: 50, max: 1000
}
returns: GPSLog[];
```

**Auth:** Driver (own logs only), Manager/Admin (all company drivers)

#### `gps_logs:getLatest`

Retrieves the most recent GPS log for a driver.

**Location:** `convex/gps_logs/getLatest.ts`

```typescript
args: {
  driverId: Id<"drivers">;
}
returns: GPSLog | null;
```

**Auth:** Driver (own logs only), Manager/Admin (all company drivers)

#### `gps_logs:getByTimeRange`

Retrieves GPS logs within a specified time window.

**Location:** `convex/gps_logs/getByTimeRange.ts`

```typescript
args: {
  driverId: Id<"drivers">;
  startTime: number; // Unix timestamp
  endTime: number; // Unix timestamp
}
returns: GPSLog[];
```

**Limit:** Maximum 30 day range

#### `gps_logs:getRouteHistory`

Retrieves GPS trail for a specific route.

**Location:** `convex/gps_logs/getRouteHistory.ts`

```typescript
args: {
  routeId: Id<"routes">;
}
returns: {
  routeId: Id<"routes">;
  driverId: Id<"drivers">;
  startTime: number;
  endTime: number;
  gpsLogs: GPSLog[];
  totalPoints: number;
}
```

---

### Exceptions

#### `exceptions:queries:getById`

Get exception details by ID.

**Location:** `convex/exceptions/queries/getById.ts`

```typescript
args: {
  exceptionId: Id<"exceptions">;
}
returns: Exception & { driver?: Driver; shipment?: Shipment } | null;
```

**Auth:** Manager/Admin only

#### `exceptions:queries:listByCompany`

List exceptions for the company with optional filters.

**Location:** `convex/exceptions/queries/listByCompany.ts`

```typescript
args: {
  severity?: "low" | "medium" | "high" | "critical";
  status?: "open" | "investigating" | "resolved" | "dismissed";
  type?: string;
  limit?: number; // Default: 50
}
returns: Exception[];
```

**Auth:** Manager/Admin only. Sorted by severity (critical first) then by creation time.

---

### Knowledge Docs

#### `knowledge_docs:searchSimilarDocs`

Vector similarity search for RAG retrieval.

**Location:** `convex/knowledge_docs/queries.ts`

```typescript
args: {
  queryEmbedding: number[]; // 768 dimensions
  category?: string;
  limit?: number; // Default: 5
}
returns: Array<{
  _id: Id<"knowledge_docs">;
  title: string;
  category: string;
  content: string;
  metadata: Record<string, unknown>;
  _score: number; // Similarity score
}>
```

#### `knowledge_docs:getDocsByCategory`

Retrieves all documents for a specific category.

**Location:** `convex/knowledge_docs/queries.ts`

```typescript
args: {
  category: string;
}
returns: Array<{
  _id: Id<"knowledge_docs">;
  title: string;
  category: string;
  metadata: Record<string, unknown>;
  preview: string; // First 200 chars
}>
```

#### `knowledge_docs:getDocById`

Retrieves a specific document by ID.

**Location:** `convex/knowledge_docs/queries.ts`

```typescript
args: {
  id: Id<"knowledge_docs">;
}
returns: KnowledgeDoc;
```

#### `knowledge_docs:getAllCategories`

Gets all knowledge categories.

**Location:** `convex/knowledge_docs/queries.ts`

```typescript
args: {}
returns: string[]; // Sorted list of unique categories
```

#### `knowledge_docs:getTrafficKnowledgeForRoute`

Searches traffic knowledge for a specific route.

**Location:** `convex/knowledge_docs/queries.ts`

```typescript
args: {
  locations: string[]; // Route locations
  queryEmbedding?: number[]; // Optional semantic search
  limit?: number; // Default: 10
}
returns: KnowledgeDoc[];
```

#### `knowledge_docs:getKnowledgeStats`

Gets knowledge base statistics.

**Location:** `convex/knowledge_docs/queries.ts`

```typescript
args: {}
returns: {
  totalDocuments: number;
  categories: Array<{ category: string; count: number }>;
  lastUpdated: number;
}
```

---

### Audit Logs

#### `audit_logs:listByCompany`

List audit logs with filtering and pagination.

**Location:** `convex/audit_logs/listByCompany.ts`

```typescript
args: {
  companyId: Id<"companies">;
  limit?: number;
  userId?: string;
  action?: string;
  entityType?: string;
  startDate?: number;
  endDate?: number;
}
returns: AuditLog[];
```

**Auth:** Admin only

**Also exports:**
- `getCount`: Get audit log count since timestamp
- `listByUser`: Get audit logs by user

---

### Cost Tracking

#### `cost_tracking:getCostSummary`

Get comprehensive cost summary for a company.

**Location:** `convex/cost_tracking/queries.ts`

```typescript
args: {
  companyId: Id<"companies">;
}
returns: {
  monthly: {
    totalCostUSD: number;
    totalTokens: number;
    requestCount: number;
    avgCostPerRequest: number;
    avgTokensPerRequest: number;
    costsByFlow: Record<string, { count: number; cost: number; tokens: number }>;
    costsByModel: Record<string, { count: number; cost: number; tokens: number }>;
  };
  daily: {
    totalCostUSD: number;
    totalTokens: number;
    requestCount: number;
    avgCostPerRequest: number;
  };
  budget: {
    monthlyBudget: number;
    spent: number;
    remaining: number;
    percentageUsed: number;
  };
  period: {
    monthStart: number;
    monthEnd: number;
    dayStart: number;
    dayEnd: number;
  };
}
```

#### `cost_tracking:getCostByFlow`

Get cost breakdown by flow type.

**Location:** `convex/cost_tracking/queries.ts`

```typescript
args: {
  companyId: Id<"companies">;
}
returns: {
  period: { monthStart: number };
  costsByFlow: Record<string, {
    requestCount: number;
    totalCostUSD: number;
    totalTokens: number;
    avgLatencyMs: number;
    successRate: number;
    avgInputTokens: number;
    avgOutputTokens: number;
  }>;
}
```

#### `cost_tracking:getMonthlyCost`

Get monthly cost trend for visualization.

**Location:** `convex/cost_tracking/queries.ts`

```typescript
args: {
  companyId: Id<"companies">;
}
returns: {
  period: { monthStart: number; monthEnd: number };
  dailyTrend: Array<{
    date: string; // YYYY-MM-DD
    cost: number;
    requests: number;
  }>;
  totalCost: number;
  totalRequests: number;
}
```

#### `cost_tracking:getRecentRuns`

Get recent workflow runs with pagination.

**Location:** `convex/cost_tracking/queries.ts`

```typescript
args: {
  companyId: Id<"companies">;
  limit?: number; // Default: 50
  flowName?: string; // Optional filter
}
returns: Array<{
  _id: string;
  flowName: string;
  model: string;
  tokensUsed: { input: number; output: number; total: number };
  costUSD: number;
  latencyMs: number;
  status: "success" | "error";
  traceId: string;
  triggeredBy: string;
  timestamp: number;
}>
```

#### `cost_tracking:getBudgetStatus`

Get budget status with alert thresholds.

**Location:** `convex/cost_tracking/queries.ts`

```typescript
args: {
  companyId: Id<"companies">;
}
returns: {
  monthlyBudget: number;
  spent: number;
  remaining: number;
  percentageUsed: number;
  alertLevel: "none" | "warning" | "critical" | "exceeded";
  requestCount: number;
  period: { monthStart: number };
}
```

**Alert Levels:**
- `none`: < 80% budget used
- `warning`: 80-94% budget used
- `critical`: 95-99% budget used
- `exceeded`: >= 100% budget used

---

### Admin

#### `admin:getAIConfig`

Get AI configuration for a company.

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
}
returns: {
  preferredModel: string;
  temperature: number;
  maxTokens: number;
  monthlyBudget: number;
  bringOwnKey: boolean;
  hasCustomKey: boolean;
}
```

#### `admin:getAuditLogs`

Fetch paginated audit logs with filtering.

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
  filters?: {
    userId?: string;
    action?: string;
    startDate?: number;
    endDate?: number;
  };
  pagination?: {
    pageNum: number;
    pageSize: number; // Default: 50
  };
}
returns: {
  logs: AuditLog[];
  pagination: {
    pageNum: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}
```

#### `admin:getAuditLogStats`

Get audit log summary statistics.

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
  days?: number; // Default: 30
}
returns: {
  totalActions: number;
  uniqueUsers: number;
  uniqueActions: number;
  topUsers: Array<{ userId: string; count: number }>;
  topActions: Array<{ action: string; count: number }>;
  period: { days: number; cutoffTime: number };
}
```

#### `admin:getUsageMetrics`

Get aggregated cost/usage metrics by time range.

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
  timeRange?: "today" | "week" | "month" | "custom"; // Default: "month"
  customStart?: number;
  customEnd?: number;
}
returns: {
  timeRange: { type: string; startTime: number; endTime: number };
  totalTokens: number;
  totalCostUSD: number;
  totalRequests: number;
  avgLatencyMs: number;
  flowBreakdown: Array<{
    flowName: string;
    requestCount: number;
    totalTokens: number;
    totalCostUSD: number;
    avgLatencyMs: number;
  }>;
  modelBreakdown: Array<{
    model: string;
    requestCount: number;
    totalTokens: number;
    totalCostUSD: number;
  }>;
}
```

#### `admin:compareCosts`

Compare costs between two time periods.

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
  period1Start: number;
  period1End: number;
  period2Start: number;
  period2End: number;
}
returns: {
  period1: { start: number; end: number; totalCostUSD: number; totalTokens: number; totalRequests: number };
  period2: { start: number; end: number; totalCostUSD: number; totalTokens: number; totalRequests: number };
  comparison: { costChange: number; tokenChange: number; requestChange: number };
}
```

#### `admin:checkRateLimit`

Check current usage vs rate limits.

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
  tier: "free" | "pro" | "enterprise";
}
returns: {
  tier: string;
  dailyLimit: number; // free: 50, pro: 200, enterprise: 1000
  used: number;
  remaining: number;
  percentageUsed: number;
  resetTime: number;
  timeUntilReset: { totalMs: number; hours: number; minutes: number };
  isExceeded: boolean;
  warningThreshold: number;
  isNearLimit: boolean;
}
```

#### `admin:getRateLimitHistory`

Get rate limit usage history.

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
  tier: "free" | "pro" | "enterprise";
  days?: number; // Default: 30
}
returns: {
  tier: string;
  dailyLimit: number;
  period: { days: number; startTime: number; endTime: number };
  dailyUsage: Array<{
    date: string; // YYYY-MM-DD
    usage: number;
    limit: number;
    percentageUsed: number;
    exceeded: boolean;
  }>;
  statistics: {
    totalUsage: number;
    avgDailyUsage: number;
    maxDailyUsage: number;
    daysWithUsage: number;
    daysExceeded: number;
    exceedRate: number;
  };
}
```

#### `admin:validateAPIKey`

Validate API key format without storing.

**Location:** `convex/admin.ts`

```typescript
args: {
  apiKey: string;
}
returns: {
  isValid: boolean;
  error?: string;
  provider?: "OpenAI" | "Google/Gemini" | "Generic Provider" | "Generic/Unknown";
  keyLength: number;
  hasPrefix: boolean;
}
```

---

## Mutations

### Companies

#### `companies:updateAIConfig`

Update AI configuration for a company.

**Location:** `convex/companies/mutations.ts`

```typescript
args: {
  companyId: Id<"companies">;
  preferredModel: string;
  temperature: number; // 0-1
  maxTokens: number; // 1-32768
}
returns: {
  success: boolean;
  aiConfig: { preferredModel: string; temperature: number; maxTokens: number };
}
```

**Auth:** Manager/Admin

#### `companies:updateBudget`

Update monthly budget (admin only).

**Location:** `convex/companies/mutations.ts`

```typescript
args: {
  companyId: Id<"companies">;
  monthlyBudget: number;
}
returns: { success: boolean; newBudget: number }
```

**Auth:** Admin only

#### `companies:updateAPIKeySettings`

Update API key settings (admin only).

**Location:** `convex/companies/mutations.ts`

```typescript
args: {
  companyId: Id<"companies">;
  bringOwnKey: boolean;
  customApiKey?: string;
}
returns: { success: boolean; bringOwnKey: boolean; hasCustomKey: boolean }
```

**Auth:** Admin only

#### `companies:rotateAPIKey`

Rotate API key (admin only).

**Location:** `convex/companies/mutations.ts`

```typescript
args: {
  companyId: Id<"companies">;
  newApiKey: string;
}
returns: { success: boolean }
```

**Auth:** Admin only

---

### Shipments

#### `shipments:mutations:create`

Create a new shipment.

**Location:** `convex/shipments/mutations/create.ts`

```typescript
args: {
  trackingNumber: string;
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  pickupCoordinates: { lat: number; lng: number };
  deliveryAddress: string;
  deliveryCoordinates: { lat: number; lng: number };
  pickupTimeWindow: { start: number; end: number };
  deliveryTimeWindow: { start: number; end: number };
  packageDetails: {
    weight: number; // kg
    dimensions: { length: number; width: number; height: number }; // cm
    description: string;
    category?: string;
    value?: number; // PHP
    requiresSignature: boolean;
    isFragile?: boolean;
  };
  priority?: "low" | "normal" | "high" | "urgent";
  specialInstructions?: string;
  notes?: string;
}
returns: Id<"shipments">
```

**Validations:**
- Coordinates must be within Philippines bounds (lat: 4-22, lng: 116-128)
- Time windows must be logical (pickup before delivery)
- Time windows must be in the future

**Auth:** Manager/Admin only

#### `shipments:mutations:assignDriver`

Assign a driver to a shipment.

**Location:** `convex/shipments/mutations/assignDriver.ts`

```typescript
args: {
  shipmentId: Id<"shipments">;
  driverId: Id<"drivers">;
  assignedBy?: string; // Defaults to authenticated user
  assignmentReason?: string; // For AI recommendations
}
returns: Shipment
```

**Validations:**
- Shipment must be in "pending" status
- Driver must belong to the same company
- Driver must be in "active" status

**Auth:** Manager/Admin only

#### `shipments:mutations:delete`

Soft delete a shipment (mark as cancelled).

**Location:** `convex/shipments/mutations/delete.ts`

```typescript
args: {
  id: Id<"shipments">;
  reason: string;
  confirmDriverAssignment?: boolean; // Required if shipment has assigned driver
}
returns: Shipment
```

**Validations:**
- Cannot delete if "in_transit" or "delivered"
- Requires confirmation if shipment has assigned driver

**Auth:** Manager/Admin only

#### `shipments:mutations:submitPOD`

Submit proof of delivery.

**Location:** `convex/shipments/mutations/submitPOD.ts`

```typescript
args: {
  shipmentId: Id<"shipments">;
  photoUrl: string;
  signatureData?: string; // Base64 encoded
  gpsLocation: { lat: number; lng: number };
  submittedBy?: string;
  deliveryNotes?: string;
  recipientName?: string;
}
returns: Shipment
```

**Validations:**
- Shipment must be in "in_transit" status
- Photo URL is required
- Signature required if package requires signature
- GPS location validated against delivery coordinates (100m threshold)

**Auth:** Driver (own shipments) or Manager/Admin (override)

#### `shipments:mutations:update`

Update shipment details.

**Location:** `convex/shipments/mutations/update.ts`

```typescript
args: {
  id: Id<"shipments">;
  updates: {
    customerName?: string;
    customerPhone?: string;
    pickupTimeWindow?: { start: number; end: number };
    deliveryTimeWindow?: { start: number; end: number };
    packageDetails?: {
      weight: number;
      dimensions: { length: number; width: number; height: number };
      description: string;
      category?: string;
      value?: number;
      requiresSignature: boolean;
      isFragile?: boolean;
    };
    priority?: string;
    specialInstructions?: string;
    notes?: string;
  };
}
returns: Shipment
```

**Cannot update:** tracking number, coordinates, status, driverId, POD data

**Auth:** Manager/Admin only

#### `shipments:mutations:updateStatus`

Update shipment status.

**Location:** `convex/shipments/mutations/updateStatus.ts`

```typescript
args: {
  shipmentId: Id<"shipments">;
  status: "pending" | "assigned" | "in_transit" | "delivered" | "failed" | "cancelled";
  reason?: string; // Required for "failed" status
  metadata?: any;
}
returns: Shipment
```

**Valid Transitions:**
- pending -> assigned, cancelled
- assigned -> in_transit, cancelled
- in_transit -> delivered, failed, cancelled
- delivered -> (terminal)
- failed -> in_transit, cancelled
- cancelled -> (terminal)

**Auth:**
- Driver: Can update to "in_transit" or "failed" (own shipments only)
- Manager/Admin: Any status (all company shipments)

---

### Routes

#### `routes:create`

Create a new route with shipment assignments.

**Location:** `convex/routes/create.ts`

```typescript
args: {
  companyId: Id<"companies">;
  driverId: Id<"drivers">;
  vehicleId: Id<"vehicles">;
  shipmentIds: Id<"shipments">[];
  optimizedOrder: number[]; // Shipment order indices
  plannedRoute: {
    coordinates: Array<{ lat: number; lng: number }>;
    distance: number;
    estimatedDuration: number;
    generatedByAI: boolean;
  };
}
returns: Id<"routes">
```

**Side Effects:**
- Updates shipments to "assigned" status
- Updates driver status to "on_route"

**Auth:** Manager/Admin only

#### `routes:update`

Update route status, actual route tracking, and timestamps.

**Location:** `convex/routes/update.ts`

```typescript
args: {
  id: Id<"routes">;
  status?: "planned" | "active" | "completed" | "abandoned";
  actualRoute?: Array<{ lat: number; lng: number; timestamp: number }>;
  startTime?: number;
  endTime?: number;
}
returns: Id<"routes">
```

**Also exports:** `appendRoutePoint` - Append GPS point to actual route for breadcrumb tracking

**Auth:** Manager/Admin/Driver (own routes only)

#### `routes:deleteRoute`

Soft delete a route (set status to abandoned).

**Location:** `convex/routes/delete.ts`

```typescript
args: {
  id: Id<"routes">;
}
returns: Id<"routes">
```

**Side Effects:**
- Releases driver back to "active"
- Unassigns all shipments (sets to "pending")

**Auth:** Manager/Admin only

**Also exports:** `hardDelete` - Hard delete (admin only, for test data cleanup)

---

### Vehicles

#### `vehicles:createMaintenanceReminder`

Create a maintenance reminder entry.

**Location:** `convex/vehicles/createMaintenanceReminder.ts`

```typescript
args: {
  vehicleId: Id<"vehicles">;
  companyId: string;
  urgency: string;
  predictedIssues: string[];
  recommendations: string[];
  nextServiceDate: number;
  createdAt: number;
}
returns: Id<"maintenance_reminders">
```

---

### Customers

#### `customers:create`

Create a new customer.

**Location:** `convex/customers/create.ts`

```typescript
args: {
  companyId: Id<"companies">;
  name: string;
  phone: string;
  defaultAddress: {
    street: string;
    city: string;
    coordinates: { lat: number; lng: number };
  };
}
returns: Id<"customers">
```

**Validation:** Phone number must be unique within company

**Auth:** Manager/Admin only

#### `customers:update`

Update customer information.

**Location:** `convex/customers/update.ts`

```typescript
args: {
  id: Id<"customers">;
  name?: string;
  phone?: string;
  defaultAddress?: {
    street: string;
    city: string;
    coordinates: { lat: number; lng: number };
  };
}
returns: Id<"customers">
```

**Auth:** Manager/Admin only

#### `customers:deleteCustomer`

Delete a customer.

**Location:** `convex/customers/delete.ts`

```typescript
args: {
  id: Id<"customers">;
}
returns: Id<"customers">
```

**Validation:** Fails if customer has active shipments

**Auth:** Manager/Admin only

---

### GPS Logs

#### `gps_logs:logGPSPoint`

Log a single GPS point from a driver.

**Location:** `convex/gps_logs/logGPSPoint.ts`

```typescript
args: {
  lat: number;
  lng: number;
  timestamp: number;
  accuracy: number;
  speed?: number;
  heading?: number;
  isMockLocation?: boolean;
  isVPNDetected?: boolean;
  batteryLevel?: number;
}
returns: {
  success: boolean;
  gpsLogId: string;
  teleportationDetected: boolean;
  teleportationEvidence?: TeleportationEvidence;
}
```

**Features:**
- Validates GPS coordinates and accuracy
- Detects teleportation fraud (>200 km/h)
- Creates exception if teleportation detected
- Updates driver's current location

**Auth:** Driver only

#### `gps_logs:batchLogGPSPoints`

Batch log multiple GPS points efficiently.

**Location:** `convex/gps_logs/batchLogGPSPoints.ts`

```typescript
args: {
  logs: Array<{
    lat: number;
    lng: number;
    timestamp: number;
    accuracy: number;
    speed?: number;
    heading?: number;
    isMockLocation?: boolean;
    isVPNDetected?: boolean;
    batteryLevel?: number;
  }>;
}
returns: {
  success: boolean;
  processed: number;
  teleportationIncidents: number;
  logs: Array<{
    gpsLogId: string;
    timestamp: number;
    teleportationDetected: boolean;
  }>;
}
```

**Limit:** Maximum 100 logs per batch

**Use Cases:**
- Syncing cached GPS logs when connectivity restored
- Backfilling historical GPS data

**Auth:** Driver only

#### `gps_logs:markMockLocation`

Mark a GPS log as having mock/fake location.

**Location:** `convex/gps_logs/markMockLocation.ts`

```typescript
args: {
  gpsLogId: Id<"gps_logs">;
  detectedAt: number;
  deviceInfo?: {
    mockLocationEnabled?: boolean;
    developerModeEnabled?: boolean;
    allowMockLocation?: boolean;
  };
}
returns: {
  success: boolean;
  exceptionId: string;
  message: string;
}
```

**Side Effects:**
- Creates HIGH severity exception
- Updates driver's fraud incident count

**Auth:** Driver (own logs), Manager/Admin

#### `gps_logs:markVPNDetected`

Mark a GPS log as captured while VPN was active.

**Location:** `convex/gps_logs/markVPNDetected.ts`

```typescript
args: {
  gpsLogId: Id<"gps_logs">;
  detectedAt: number;
  vpnInfo?: {
    isActive: boolean;
    type?: string;
    serverLocation?: string;
    tunnelType?: string;
  };
}
returns: {
  success: boolean;
  exceptionId: string;
  message: string;
}
```

**Side Effects:**
- Creates HIGH severity exception
- Updates driver's fraud incident count

**Auth:** Driver (own logs), Manager/Admin

---

### Exceptions

#### `exceptions:create`

Create a new exception record.

**Location:** `convex/exceptions/create.ts`

```typescript
args: {
  shipmentId?: Id<"shipments">;
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  description: string;
  aiConfidence?: number; // 0-1
  metadata?: any;
}
returns: Id<"exceptions">
```

**Exception Types:**
- `geofence_violation`: POD submitted outside acceptable range
- `delivery_failed`: Delivery could not be completed
- `fraud_suspected`: AI-detected fraud
- `route_deviation`: Driver deviated from planned route
- `vehicle_issue`: Vehicle breakdown or maintenance needed

**Auth:** Driver (own shipments), Manager/Admin (all company shipments)

#### `exceptions:mutations:updateStatus`

Update exception status.

**Location:** `convex/exceptions/mutations/updateStatus.ts`

```typescript
args: {
  exceptionId: Id<"exceptions">;
  status: "open" | "investigating" | "resolved" | "dismissed";
  resolutionNotes?: string;
}
returns: Id<"exceptions">
```

**Auth:** Manager/Admin only

---

### Audit Logs

#### `audit_logs:create`

Create an audit log entry.

**Location:** `convex/audit_logs/create.ts`

```typescript
args: {
  companyId: Id<"companies">;
  userId: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId: string;
  changes?: {
    before?: any;
    after?: any;
  };
  metadata?: any;
  ipAddress?: string;
  userAgent?: string;
  timestamp: number;
}
returns: Id<"audit_logs">
```

**Used by:** `createAuditLog()` helper function in `convex/lib/auth`

---

### Knowledge Docs

#### `knowledge_docs:createKnowledgeDoc`

Create a new knowledge document with embedding.

**Location:** `convex/knowledge_docs/mutations.ts`

```typescript
args: {
  title: string;
  category: string;
  content: string;
  embedding: number[]; // 768 dimensions
  metadata: {
    source: string;
    vehicleType?: string;
    lastUpdated: number;
  };
}
returns: Id<"knowledge_docs">
```

#### `knowledge_docs:batchCreateKnowledgeDocs`

Batch create multiple knowledge documents.

**Location:** `convex/knowledge_docs/mutations.ts`

```typescript
args: {
  documents: Array<{
    title: string;
    category: string;
    content: string;
    embedding: number[];
    metadata: {
      source: string;
      vehicleType?: string;
      lastUpdated: number;
    };
  }>;
}
returns: Id<"knowledge_docs">[]
```

#### `knowledge_docs:updateKnowledgeDoc`

Update an existing knowledge document.

**Location:** `convex/knowledge_docs/mutations.ts`

```typescript
args: {
  id: Id<"knowledge_docs">;
  title?: string;
  content?: string;
  embedding?: number[]; // Optional if content unchanged
  metadata?: {
    source: string;
    vehicleType?: string;
    lastUpdated: number;
  };
}
returns: Id<"knowledge_docs">
```

#### `knowledge_docs:deleteKnowledgeDoc`

Delete a knowledge document.

**Location:** `convex/knowledge_docs/mutations.ts`

```typescript
args: {
  id: Id<"knowledge_docs">;
}
returns: Id<"knowledge_docs">
```

#### `knowledge_docs:clearCategory`

Clear all documents in a category.

**Location:** `convex/knowledge_docs/mutations.ts`

```typescript
args: {
  category: string;
}
returns: number; // Number of documents deleted
```

#### `knowledge_docs:rebuildCategory`

Rebuild knowledge base for a category.

**Location:** `convex/knowledge_docs/mutations.ts`

```typescript
args: {
  category: string;
  documents: Array<{
    title: string;
    content: string;
    embedding: number[];
  }>;
}
returns: number; // Number of documents created
```

---

### Maintenance Reminders

#### `maintenance_reminders:create`

Create a maintenance reminder.

**Location:** `convex/maintenance_reminders/create.ts`

```typescript
args: {
  vehicleId: Id<"vehicles">;
  companyId: string;
  urgency: string;
  predictedIssues: string[];
  recommendations: string[];
  nextServiceDate: number;
  createdAt: number;
}
returns: Id<"maintenance_reminders">
```

#### `maintenance_reminders:markCompleted`

Mark a maintenance reminder as completed.

**Location:** `convex/maintenance_reminders/create.ts`

```typescript
args: {
  reminderId: Id<"maintenance_reminders">;
  completedAt: number;
}
returns: Id<"maintenance_reminders">
```

#### `maintenance_reminders:update`

Update a maintenance reminder.

**Location:** `convex/maintenance_reminders/create.ts`

```typescript
args: {
  reminderId: Id<"maintenance_reminders">;
  urgency?: string;
  predictedIssues?: string[];
  recommendations?: string[];
  nextServiceDate?: number;
  status?: string;
}
returns: Id<"maintenance_reminders">
```

#### `maintenance_reminders:remove`

Delete a maintenance reminder.

**Location:** `convex/maintenance_reminders/create.ts`

```typescript
args: {
  reminderId: Id<"maintenance_reminders">;
}
returns: Id<"maintenance_reminders">
```

---

### Cost Tracking

#### `cost_tracking:createWorkflowRun`

Log AI workflow execution.

**Location:** `convex/cost_tracking/mutations.ts`

```typescript
args: {
  companyId: Id<"companies">;
  flowName: string;
  input: any;
  output: any;
  model: string;
  tokensUsed: {
    input: number;
    output: number;
    total: number;
  };
  costUSD: number;
  latencyMs: number;
  status: "success" | "error";
  traceId?: string;
  triggeredBy?: string;
  errorMessage?: string;
}
returns: Id<"ai_workflow_runs">
```

#### `cost_tracking:updateBudget`

Update company monthly budget (admin only).

**Location:** `convex/cost_tracking/mutations.ts`

```typescript
args: {
  companyId: Id<"companies">;
  monthlyBudget: number;
}
returns: { success: boolean; newBudget: number }
```

**Auth:** Admin only

#### `cost_tracking:createBudgetAlert`

Create a budget alert exception.

**Location:** `convex/cost_tracking/mutations.ts`

```typescript
args: {
  companyId: Id<"companies">;
  threshold: number; // Percentage (80, 95, 100)
  currentSpend: number;
  monthlyBudget: number;
}
returns: Id<"exceptions">
```

---

### Admin

#### `admin:updateAIConfig`

Update AI configuration (admin only).

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
  preferredModel: string;
  temperature: number; // 0-1
  maxTokens: number; // 1-32768
}
returns: { success: boolean; aiConfig: {...} }
```

#### `admin:updateAPIKey`

Update custom API key (admin only).

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
  customApiKey: string;
  bringOwnKey: boolean;
}
returns: { success: boolean; bringOwnKey: boolean; hasCustomKey: boolean }
```

#### `admin:rotateAPIKey`

Rotate API key (admin only).

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
  newApiKey: string;
}
returns: { success: boolean; rotatedAt: number; hadKeyBefore: boolean }
```

#### `admin:removeAPIKey`

Remove custom API key (admin only).

**Location:** `convex/admin.ts`

```typescript
args: {
  companyId: Id<"companies">;
}
returns: { success: boolean; removedAt: number }
```

---

## Actions

### AI Workflows

#### `ai:autoDispatch`

Trigger the auto-dispatch workflow for shipment-to-driver assignment optimization.

**Location:** `convex/ai/autoDispatch.ts`

```typescript
args: {
  companyId: Id<"companies">;
  timeWindow?: string; // e.g., "2 hours"
  maxRecommendations?: number; // Default: 3
}
returns: {
  recommendations: Array<{
    shipmentId: string;
    driverId: string;
    confidence: number;
    reason: string;
  }>;
}
```

#### `ai:runManagerAssistant`

Execute the Manager Assistant conversational AI workflow.

**Location:** `convex/ai/runManagerAssistant.ts`

```typescript
args: {
  companyId: Id<"companies">;
  message: string;
  conversationHistory?: Array<{
    role: "user" | "assistant" | "system";
    content: string;
    timestamp?: number;
  }>;
  quickAction?: string;
}
returns: {
  response: string;
  toolCalls: Array<{
    tool: string;
    parameters: Record<string, unknown>;
    result: unknown;
  }>;
  suggestions: string[];
  requiresConfirmation: boolean;
  confirmationDetails?: {
    action: string;
    parameters: Record<string, unknown>;
    reason: string;
  };
}
```

---

## Error Responses

All Convex functions may return errors in the following format:

### AuthError

```typescript
{
  code: "UNAUTHORIZED" | "FORBIDDEN" | "INVALID_TOKEN";
  message: string;
}
```

### Validation Error

```typescript
{
  message: string; // Describes validation failure
}
```

---

## Common Patterns

### Pagination

Most list queries support pagination with `limit` parameter:

```typescript
const results = await ctx.runQuery("module:list", {
  limit: 50 // Default varies by query
});
```

### Date Ranges

Date range filters use Unix timestamps (milliseconds):

```typescript
const now = Date.now();
const oneDayAgo = now - 24 * 60 * 60 * 1000;

const results = await ctx.runQuery("module:list", {
  startDate: oneDayAgo,
  endDate: now
});
```

### Multi-tenancy

All queries automatically scope data by the authenticated user's company:

```typescript
const user = await requireManager(ctx);
// All queries automatically filter by user.companyId
```

---

## Type Definitions

### DriverStatus

```typescript
type DriverStatus = "active" | "on_route" | "en_route_to_pickup" | "delayed" | "offline" | "idle";
```

### ShipmentStatus

```typescript
type ShipmentStatus = "pending" | "assigned" | "in_transit" | "delivered" | "failed" | "cancelled";
```

### RouteStatus

```typescript
type RouteStatus = "planned" | "active" | "completed" | "abandoned";
```

### ExceptionSeverity

```typescript
type ExceptionSeverity = "low" | "medium" | "high" | "critical";
```

### UserRole

```typescript
type UserRole = "admin" | "manager" | "driver";
```

---

## Convex Function Naming Convention

Functions are referenced using the pattern `module:function`:

```typescript
// Queries
ctx.runQuery("companies:get", { companyId: ... })
ctx.runQuery("shipments:queries:listByCompany", { status: "pending" })

// Mutations
ctx.runMutation("shipments:mutations:create", { ... })

// Actions
ctx.runAction("ai:autoDispatch", { companyId: ... })
```

---

## Additional Resources

- [Convex Schema Documentation](../convex/schema.ts)
- [Convex Specification](../convex/SPEC.md)
- [Authentication Module](../convex/lib/auth.ts)
- [CLAUDE.md](../CLAUDE.md) - Project coding standards
