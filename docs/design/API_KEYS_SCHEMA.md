# API Keys Schema Design

> **Phase 2 Feature** - B2B Partner Authentication

## Overview

The `api_keys` table stores authentication credentials for external B2B partners (e.g., e-commerce platforms, ERP systems) to access NEXUS shipment data programmatically.

## Table Schema

```typescript
api_keys: defineTable({
  companyId: v.id("companies"),     // Multi-tenant ownership
  name: v.string(),                 // Human-readable name (e.g., "Shopify Integration")
  keyHash: v.string(),              // bcrypt hash of the API key
  keyPrefix: v.string(),            // First 8-12 chars for identification
  scopes: v.array(v.string()),      // Permission scopes
  active: v.boolean(),              // Can be deactivated without deletion
  expiresAt: v.optional(v.number()),// Optional expiration timestamp
  lastUsedAt: v.optional(v.number()),// For analytics
  createdBy: v.string(),            // User who created the key
  createdAt: v.number(),            // Creation timestamp
})
```

## API Key Format

```
nx_live_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

- **Prefix**: `nx_live_` (production) or `nx_test_` (testing)
- **Random**: 32 cryptographically random alphanumeric characters
- **Total**: 40 characters

## Scopes

| Scope | Description |
|-------|-------------|
| `read:tracking` | Access public tracking endpoint |
| `read:shipments` | Access detailed shipment info |
| `write:shipments` | Create/update shipments (future) |

## Convex Functions

### Mutations

#### `api_keys:create`
```typescript
args: {
  companyId: id("companies"),
  name: string,
  scopes: string[],
  expiresInDays?: number,
  createdBy: string,
}
returns: {
  keyId: id("api_keys"),
  key: string,        // Full key - returned only once!
  prefix: string,
  scopes: string[],
  expiresAt?: number,
}
```

#### `api_keys:revoke`
```typescript
args: {
  keyId: id("api_keys"),
  companyId: id("companies"),
}
returns: { success: boolean }
```

### Queries

#### `api_keys:list`
```typescript
args: {
  companyId: id("companies"),
  includeInactive?: boolean,
}
returns: Array<{
  id: id("api_keys"),
  name: string,
  keyPrefix: string,
  scopes: string[],
  active: boolean,
  expiresAt?: number,
  lastUsedAt?: number,
  createdAt: number,
}>
```

#### `api_keys:validate`
```typescript
args: {
  keyHash: string,
  requiredScope?: string,
}
returns: {
  valid: boolean,
  companyId?: id("companies"),
  scopes?: string[],
  reason?: string,
}
```

## Security Considerations

1. **Hashing**: Keys are hashed using SHA-256 (or bcrypt in production)
2. **Prefix Only**: The key prefix is stored for identification
3. **Single Display**: Full key is shown only once at creation
4. **Scope Validation**: Each request checks if the key has required scope
5. **Expiration**: Optional expiration for temporary access
6. **Revocation**: Keys can be deactivated without deletion

## HTTP Layer Integration

The HTTP layer should:

1. Extract the API key from `Authorization: Bearer <key>` header
2. Hash the key and call `api_keys:validate`
3. Check required scope for the endpoint
4. Call the underlying Convex function with validated `companyId`
5. Update `lastUsedAt` timestamp

## Rate Limiting

API keys are subject to the same rate limits as IP-based requests:

| Plan | Limit |
|------|-------|
| Free | 1,000 requests/day |
| Pro | 10,000 requests/day |
| Enterprise | Custom |

## Example Usage

```typescript
// Create a new API key
const result = await ctx.runMutation("api_keys:create", {
  companyId: company._id,
  name: "Shopify Integration",
  scopes: ["read:tracking", "read:shipments"],
  expiresInDays: 90,
  createdBy: userId,
});

// Store the key - it won't be shown again!
console.log(result.key); // nx_live_abc123...

// Validate an incoming request
const validation = await ctx.runQuery("api_keys:validate", {
  keyHash: hashedKey,
  requiredScope: "read:tracking",
});

if (validation.valid) {
  // Proceed with request using validation.companyId
}
```

---

**Version**: 1.0.0
**Status**: Design Complete
