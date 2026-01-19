# NEXUS Authentication & Authorization Module

## Overview

This module provides comprehensive authentication and authorization for the NEXUS Fleet Management Platform, integrating Clerk JWT validation with Role-Based Access Control (RBAC) and multi-tenant company scoping.

## Features

- ✅ **Clerk JWT Validation** - Secure token validation using Convex auth
- ✅ **Role-Based Access Control** - Admin, Manager, and Driver roles
- ✅ **Multi-Tenant Data Scoping** - Automatic company-level data isolation
- ✅ **Audit Logging** - Compliance-ready audit trail for all operations
- ✅ **Type-Safe Errors** - Structured error handling with error codes
- ✅ **Helper Functions** - Convenience functions for common auth patterns

## Installation

The module is located at `convex/lib/auth.ts` and requires no additional dependencies beyond Convex and Clerk.

## Quick Start

### 1. Basic Authorization Check

```typescript
import { query } from "./_generated/server";
import { requireRole } from "./lib/auth";

export const myProtectedQuery = query({
  args: {},
  handler: async (ctx, args) => {
    // Require manager or admin role
    const user = await requireRole(ctx, ["manager", "admin"]);

    // User is authorized - proceed with logic
    // All data automatically scoped to user.companyId

    return { message: "Hello " + user.name };
  },
});
```

### 2. Manager-Only Endpoint

```typescript
import { mutation } from "./_generated/server";
import { requireManager } from "./lib/auth";

export const createShipment = mutation({
  args: { /* ... */ },
  handler: async (ctx, args) => {
    // Only managers and admins can create shipments
    const user = await requireManager(ctx);

    // Create shipment scoped to user's company
    await ctx.db.insert("shipments", {
      companyId: user.companyId,
      // ...
    });
  },
});
```

### 3. Driver-Only Endpoint

```typescript
import { query } from "./_generated/server";
import { requireRole } from "./lib/auth";

export const getMyRoutes = query({
  args: {},
  handler: async (ctx, args) => {
    // Only drivers can access their own routes
    const user = await requireRole(ctx, ["driver"]);

    // Get driver profile
    const driver = await ctx.runQuery("drivers:getByUserId", {
      userId: user.userId,
    });

    // Return driver's routes
    return await ctx.db
      .query("routes")
      .withIndex("by_driver", (q) => q.eq("driverId", driver._id))
      .collect();
  },
});
```

## API Reference

### Core Functions

#### `requireRole(ctx, allowedRoles)`

Validates that the authenticated user has one of the required roles.

**Parameters:**
- `ctx` - Convex query/mutation/action context
- `allowedRoles` - Array of permitted roles: `["admin"] | ["manager"] | ["driver"]`

**Returns:** `Promise<AuthenticatedUser>`
```typescript
{
  userId: string;      // Clerk user ID
  role: UserRole;      // "admin" | "manager" | "driver"
  companyId: string;   // Company ID for data scoping
  name?: string;       // User's name
  email?: string;      // User's email
}
```

**Throws:**
- `AuthError` with code `"UNAUTHORIZED"` - No valid authentication token
- `AuthError` with code `"FORBIDDEN"` - User lacks required role

**Example:**
```typescript
const user = await requireRole(ctx, ["manager", "admin"]);
console.log(`User ${user.name} is a ${user.role}`);
```

#### `requireManager(ctx)`

Convenience function that requires manager or admin role.

**Parameters:**
- `ctx` - Convex context

**Returns:** `Promise<AuthenticatedUser>`

**Example:**
```typescript
const user = await requireManager(ctx); // Allows "manager" or "admin"
```

#### `requireAdmin(ctx)`

Convenience function that requires admin role only.

**Parameters:**
- `ctx` - Convex context

**Returns:** `Promise<AuthenticatedUser>`

**Example:**
```typescript
const user = await requireAdmin(ctx); // Allows only "admin"
```

#### `getUserIdentity(ctx)`

Validates JWT token and returns user identity from Clerk.

**Parameters:**
- `ctx` - Convex context

**Returns:** `Promise<{ subject: string; name?: string; email?: string }>`

**Throws:**
- `AuthError` with code `"UNAUTHORIZED"` - No valid identity found

#### `getCompanyForUser(ctx, clerkUserId)`

Retrieves the company ID for multi-tenant data scoping.

**Parameters:**
- `ctx` - Convex context
- `clerkUserId` - Clerk user ID (subject from JWT)

**Returns:** `Promise<string>` - Company ID

**Throws:**
- `AuthError` - User not found or not associated with a company

### Access Control Helpers

#### `canAccessDriverData(ctx, targetDriverId)`

Checks if a user can access a specific driver's data.

**Rules:**
- Drivers can only access their own data
- Managers/Admins can access any driver in their company

**Parameters:**
- `ctx` - Convex context
- `targetDriverId` - Driver ID being accessed

**Returns:** `Promise<boolean>`

**Throws:**
- `AuthError` - Access denied

#### `requireCompanyShipment(ctx, shipmentId)`

Validates that a shipment belongs to the user's company.

**Parameters:**
- `ctx` - Convex context
- `shipmentId` - Shipment ID being accessed

**Returns:** `Promise<Shipment>` - The shipment object

**Throws:**
- `AuthError` - Shipment not found or belongs to different company

### Audit Logging

#### `createAuditLog(ctx, user, action, entityType, entityId, changes?, metadata?)`

Creates an audit log entry for compliance and debugging.

**Parameters:**
- `ctx` - Convex mutation context
- `user` - Authenticated user from `requireRole()`
- `action` - Action performed (e.g., `"shipment.created"`)
- `entityType` - Type of entity (e.g., `"shipment"`)
- `entityId` - ID of the entity
- `changes` - Optional before/after state
- `metadata` - Additional contextual information

**Returns:** `Promise<void>`

**Example:**
```typescript
const user = await requireManager(ctx);

// Create shipment
const shipmentId = await ctx.db.insert("shipments", { /* ... */ });

// Log the action
await createAuditLog(
  ctx,
  user,
  "shipment.created",
  "shipment",
  shipmentId.toString(),
  undefined,
  { source: "manager_app" }
);
```

### Error Handling

#### `isAuthError(error)`

Type guard to check if an error is an `AuthError`.

**Parameters:**
- `error` - Any error object

**Returns:** `boolean`

**Example:**
```typescript
try {
  await requireAdmin(ctx);
} catch (error) {
  if (isAuthError(error)) {
    console.log("Auth error:", error.code, error.message);
  }
}
```

#### `getAuthErrorCode(error)`

Extracts error code from AuthError or returns default.

**Parameters:**
- `error` - Any error object

**Returns:** `string` - Error code or `"UNKNOWN"`

## User Roles

### Admin
- Full system access
- Can modify AI configuration
- Can manage company settings
- Can access all company data

### Manager
- Can create/modify shipments
- Can assign drivers to routes
- Can view all company operations
- Cannot modify system configuration

### Driver
- Can only access own data
- Can update GPS location
- Can view assigned routes
- Can submit proof of delivery

## Multi-Tenancy

All data is automatically scoped to the user's company for security:

```typescript
const user = await requireRole(ctx, ["manager"]);

// This query automatically returns only company data
const shipments = await ctx.db
  .query("shipments")
  .withIndex("by_company", (q) => q.eq("companyId", user.companyId))
  .collect();
```

## Security Best Practices

### 1. Always Call Auth Functions First

```typescript
export const myFunction = mutation({
  args: { /* ... */ },
  handler: async (ctx, args) => {
    // ✅ GOOD: Auth check first
    const user = await requireRole(ctx, ["manager"]);
    const data = await ctx.db.get(args.id);

    // ❌ BAD: Data access before auth
    const data = await ctx.db.get(args.id);
    const user = await requireRole(ctx, ["manager"]);
  },
});
```

### 2. Use Specific Role Requirements

```typescript
// ✅ GOOD: Specific role requirement
const user = await requireRole(ctx, ["admin"]);

// ❌ BAD: Overly permissive
const user = await requireRole(ctx, ["driver", "manager", "admin"]);
```

### 3. Log All State Changes

```typescript
const user = await requireManager(ctx);

// Before state
const before = await ctx.db.get(args.id);

// Make changes
await ctx.db.patch(args.id, args.changes);

// After state
const after = await ctx.db.get(args.id);

// Log audit trail
await createAuditLog(ctx, user, "entity.updated", "entity", args.id, {
  before,
  after,
});
```

### 4. Validate Cross-Company Access

```typescript
const user = await requireManager(ctx);

const resource = await ctx.db.get(args.resourceId);

// Always validate company ownership
if (resource.companyId !== user.companyId) {
  throw new Error("Access denied");
}
```

## Error Codes

| Code | Description |
|------|-------------|
| `UNAUTHORIZED` | No valid authentication token |
| `FORBIDDEN` | User lacks required role or permissions |
| `INVALID_TOKEN` | Malformed or invalid JWT token |

## Testing

### Mock Auth Context

```typescript
import { requireRole } from "./auth";

// Mock ctx for testing
const mockCtx = {
  auth: {
    getUserIdentity: async () => ({
      subject: "user_123",
      name: "Test User",
      email: "test@example.com",
    }),
  },
  runQuery: async (query: string, args: any) => {
    // Return mock data
  },
};

// Test auth
const user = await requireRole(mockCtx, ["manager"]);
console.log(user); // { userId: "user_123", role: "manager", ... }
```

## Dependencies

- **Convex** - Serverless backend and auth
- **Clerk** - JWT authentication and user management
- **TypeScript** - Type safety for all auth operations

## Files

- `convex/lib/auth.ts` - Main auth module
- `convex/lib/auth.examples.ts` - Usage examples
- `convex/drivers/getByUserId.ts` - Driver lookup query
- `convex/drivers/get.ts` - Driver by ID query
- `convex/users/getProfile.ts` - User profile query
- `convex/users/get.ts` - User lookup query
- `convex/shipments/get.ts` - Shipment lookup query
- `convex/audit_logs/create.ts` - Audit log creation mutation

## Support

For questions or issues, refer to:
- NEXUS SPEC.md - Complete technical specification
- CLAUDE.md - Project development guidelines
- Convex Auth Docs: https://docs.convex.dev/auth
- Clerk Docs: https://clerk.com/docs
