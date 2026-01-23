# Zod Validation Strategy

> **Phase 2 Feature** - Public Tracking API Validation

## Overview

Zod schemas provide runtime validation for the public tracking API endpoints. All inputs are validated before processing, and outputs are sanitized before returning to clients.

## Tracking Number Validation

### Schema Definition

```typescript
import { z } from "zod";

/**
 * Public tracking token format: NXS-XXXXXXXXX
 * - 3 character prefix: "NXS-"
 * - 9 alphanumeric characters (no I, O, 0, 1 to avoid confusion)
 */
export const trackingNumberSchema = z.string().regex(
  /^NXS-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{9}$/,
  {
    message: "Invalid tracking number format. Expected: NXS-XXXXXXXXX",
  }
);

/**
 * Alternative: Accept tracking number with or without prefix
 */
export const flexibleTrackingNumberSchema = z.string().transform((val) => {
  // Add prefix if missing
  if (!val.startsWith("NXS-")) {
    return `NXS-${val.toUpperCase()}`;
  }
  return val.toUpperCase();
}).pipe(trackingNumberSchema);
```

### Usage

```typescript
// In HTTP handler
import { trackingNumberSchema } from "./schemas";

export async function GET(
  request: Request,
  { params }: { params: { trackingNumber: string } }
) {
  // Validate tracking number
  const trackingNumber = trackingNumberSchema.parse(params.trackingNumber);

  // Call Convex with validated input
  const result = await ctx.runQuery("tracking_tokens:publicTracking", {
    token: trackingNumber,
  });

  return Response.json(result);
}
```

## API Key Validation

### Schema Definition

```typescript
/**
 * API key format: nx_live_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
 * - 8 character prefix: "nx_live_" or "nx_test_"
 * - 32 alphanumeric characters
 */
export const apiKeySchema = z.string().regex(
  /^nx_(live|test)_[a-zA-Z0-9]{32}$/,
  {
    message: "Invalid API key format",
  }
);

/**
 * Authorization header parser
 */
export const authorizationHeaderSchema = z.string().transform((val) => {
  // Extract key from "Bearer <key>" format
  const match = val.match(/^Bearer\s+(.+)$/);
  if (!match) {
    throw new Error("Invalid authorization header format. Expected: Bearer <key>");
  }
  return match[1];
}).pipe(apiKeySchema);

/**
 * Scope validation
 */
export const apiScopeSchema = z.enum([
  "read:tracking",
  "read:shipments",
  "write:shipments",
]);

export const scopesSchema = z.array(apiScopeSchema);
```

### Usage

```typescript
// In HTTP middleware
export async function validateApiKey(
  request: Request,
  requiredScope?: string
) {
  const authHeader = request.headers.get("Authorization");

  if (!authHeader) {
    throw new Error("Missing Authorization header");
  }

  // Extract and validate format
  const apiKey = authorizationHeaderSchema.parse(authHeader);

  // Hash and validate against database
  const keyHash = await hashApiKey(apiKey);
  const validation = await ctx.runQuery("api_keys:validate", {
    keyHash,
    requiredScope,
  });

  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  return validation;
}
```

## Response Schemas

### Public Tracking Response

```typescript
/**
 * Shipment status enum
 */
export const shipmentStatusSchema = z.enum([
  "pending",
  "assigned",
  "in_transit",
  "delivered",
  "failed",
  "cancelled",
]);

/**
 * Timeline entry
 */
export const timelineEntrySchema = z.object({
  status: z.string(),
  timestamp: z.number(),
  description: z.string(),
});

/**
 * Proof of delivery
 */
export const proofOfDeliverySchema = z.object({
  photoUrl: z.string().url().nullable(),
  signature: z.boolean(),
});

/**
 * Current location
 */
export const currentLocationSchema = z.object({
  city: z.string(),
  province: z.string(),
});

/**
 * Full tracking response
 */
export const trackingResponseSchema = z.object({
  trackingNumber: trackingNumberSchema,
  status: shipmentStatusSchema,
  statusDescription: z.string(),
  estimatedDelivery: z.number().nullable(),
  currentLocation: currentLocationSchema.nullable(),
  timeline: z.array(timelineEntrySchema),
  deliveredAt: z.number().nullable(),
  proofOfDelivery: proofOfDeliverySchema.nullable(),
});

/**
 * Extended B2B tracking response
 */
export const b2bTrackingResponseSchema = trackingResponseSchema.extend({
  customerName: z.string(),
  deliveryAddress: z.string(),
  customerPhone: z.string(), // Masked: ***-***-1234
  items: z.array(z.object({
    description: z.string(),
    weight: z.number(),
  })),
  driver: z.object({
    name: z.string(),
    phone: z.string(), // Masked
  }).nullable(),
  vehicle: z.object({
    plateNumber: z.string(),
    type: z.string(),
  }).nullable(),
});
```

### Usage

```typescript
// Validate response before sending
export async function GET(request: Request) {
  const result = await getTrackingData(params.trackingNumber);

  // Sanitize and validate response
  const response = trackingResponseSchema.parse(result);

  return Response.json(response);
}
```

## Error Response Schemas

```typescript
/**
 * Error response format
 */
export const errorResponseSchema = z.object({
  error: z.enum([
    "not_found",
    "rate_limited",
    "invalid_key",
    "expired_key",
    "insufficient_scope",
    "invalid_request",
  ]),
  message: z.string(),
  retryAfter: z.number().optional(),
});

/**
 * Create error response
 */
export function createErrorResponse(
  code: string,
  message: string,
  retryAfter?: number
) {
  return errorResponseSchema.parse({
    error: code,
    message,
    ...(retryAfter && { retryAfter }),
  });
}
```

## Input Sanitization

### String Trimming

```typescript
/**
 * Auto-trim strings in Zod schemas
 */
export const trimmedString = z.string().transform((val) => val.trim());

/**
 * Case-insensitive tracking number lookup
 */
export const caseInsensitiveTrackingNumber = z.string()
  .transform((val) => val.trim().toUpperCase())
  .pipe(trackingNumberSchema);
```

### XSS Prevention

```typescript
/**
 * Sanitize HTML in user input
 */
export const sanitizedString = z.string().transform((val) => {
  // Basic HTML escaping
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
});
```

## Rate Limiting Headers

```typescript
/**
 * Rate limit metadata
 */
export const rateLimitHeadersSchema = z.object({
  "X-RateLimit-Limit": z.coerce.number(),
  "X-RateLimit-Remaining": z.coerce.number(),
  "X-RateLimit-Reset": z.coerce.number(),
});

/**
 * Add rate limit headers to response
 */
export function addRateLimitHeaders(
  response: Response,
  limit: number,
  remaining: number,
  reset: number
): Response {
  response.headers.set("X-RateLimit-Limit", limit.toString());
  response.headers.set("X-RateLimit-Remaining", remaining.toString());
  response.headers.set("X-RateLimit-Reset", reset.toString());
  return response;
}
```

## Complete Validation Pipeline

```typescript
// api/v1/track/[trackingNumber]/route.ts

import { trackingNumberSchema, trackingResponseSchema, createErrorResponse } from "@/schemas";

export async function GET(
  request: Request,
  { params }: { params: { trackingNumber: string } }
) {
  try {
    // 1. Validate input
    const trackingNumber = trackingNumberSchema.parse(params.trackingNumber);

    // 2. Check rate limits
    const rateLimit = await checkRateLimit(request);
    if (!rateLimit.allowed) {
      return createErrorResponse("rate_limited", "Too many requests", rateLimit.retryAfter);
    }

    // 3. Fetch data
    const result = await ctx.runQuery("tracking_tokens:publicTracking", {
      token: trackingNumber,
    });

    // 4. Validate output
    const response = trackingResponseSchema.parse(result);

    // 5. Add rate limit headers
    return new Response(JSON.stringify(response), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...getRateLimitHeaders(rateLimit),
      },
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return createErrorResponse("invalid_request", error.errors[0].message);
    }
    throw error;
  }
}
```

---

**Version**: 1.0.0
**Status**: Design Complete
