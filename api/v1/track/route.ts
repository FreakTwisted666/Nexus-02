/**
 * NEXUS Fleet Management Platform
 *
 * Public Tracking API Endpoint
 *
 * HTTP endpoint for customer-facing shipment tracking.
 * No authentication required - uses public tracking tokens.
 *
 * Route: GET /api/v1/track/:trackingNumber
 *
 * @module api/v1/track/route
 */

import { NextRequest, NextResponse } from "next/server";
import { fetchQuery } from "convex/nextjs";
import { z } from "zod";

// Import Convex functions
import { api } from "../../../convex/_generated/api";

/**
 * Tracking number validation schema
 * Format: NXS-XXXXXXXXX (9 alphanumeric chars after prefix)
 */
const trackingNumberSchema = z
  .string()
  .min(10)
  .max(15)
  .transform((val) => {
    // Normalize: uppercase and ensure prefix
    const normalized = val.trim().toUpperCase();
    if (!normalized.startsWith("NXS-")) {
      return `NXS-${normalized.replace(/^NXS-?/, "")}`;
    }
    return normalized;
  })
  .refine(
    (val) => /^NXS-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{9}$/.test(val),
    "Invalid tracking number format. Expected: NXS-XXXXXXXXX"
  );

/**
 * Rate limiting configuration
 */
const RATE_LIMITS = {
  PUBLIC: 100, // requests per minute per IP
  FREE_PLAN: 1000, // requests per day
  PRO_PLAN: 10000, // requests per day
};

/**
 * In-memory rate limit store (use Redis in production)
 */
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

/**
 * Check rate limit for IP address
 */
function checkRateLimit(ip: string, limit: number): { allowed: boolean; retryAfter?: number } {
  const now = Date.now();
  const minute = 60 * 1000;
  const windowStart = now - (now % minute);

  let record = rateLimitStore.get(ip);
  if (!record || record.resetTime < windowStart) {
    record = { count: 0, resetTime: windowStart + minute };
    rateLimitStore.set(ip, record);
  }

  if (record.count >= limit) {
    return {
      allowed: false,
      retryAfter: Math.ceil((record.resetTime - now) / 1000),
    };
  }

  record.count++;
  return { allowed: true };
}

/**
 * Error response builder
 */
function errorResponse(
  code: "not_found" | "rate_limited" | "invalid_request",
  message: string,
  retryAfter?: number
): NextResponse {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (retryAfter) {
    headers["Retry-After"] = retryAfter.toString();
  }

  return NextResponse.json(
    {
      error: code,
      message,
      ...(retryAfter && { retryAfter }),
    },
    { status: code === "not_found" ? 404 : code === "rate_limited" ? 429 : 400, headers }
  );
}

/**
 * GET /api/v1/track/:trackingNumber
 *
 * Public tracking endpoint - no authentication required
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { trackingNumber: string } }
): Promise<NextResponse> {
  try {
    // 1. Extract client IP for rate limiting
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0] ||
      request.headers.get("x-real-ip") ||
      "unknown";

    // 2. Check rate limit
    const rateLimit = checkRateLimit(ip, RATE_LIMITS.PUBLIC);
    if (!rateLimit.allowed) {
      return errorResponse(
        "rate_limited",
        "Too many requests. Please try again later.",
        rateLimit.retryAfter
      );
    }

    // 3. Validate tracking number
    let trackingNumber: string;
    try {
      trackingNumber = trackingNumberSchema.parse(params.trackingNumber);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return errorResponse("invalid_request", error.errors[0].message);
      }
      return errorResponse("invalid_request", "Invalid tracking number");
    }

    // 4. Query Convex for tracking data
    const result = await fetchQuery(api.tracking_tokens.publicTracking, {
      token: trackingNumber,
    });

    // 5. Build response with rate limit headers
    const remainingRateLimit = RATE_LIMITS.PUBLIC - (rateLimitStore.get(ip)?.count || 0);

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=30", // Cache for 30 seconds
        "X-RateLimit-Limit": RATE_LIMITS.PUBLIC.toString(),
        "X-RateLimit-Remaining": remainingRateLimit.toString(),
        "X-RateLimit-Reset": ((Date.now() / 60000) * 60000 + 60000).toString(),
      },
    });

  } catch (error) {
    // Handle Convex errors
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return errorResponse("not_found", "No shipment found with this tracking number");
      }
      if (error.message.includes("deactivated")) {
        return errorResponse("not_found", "Tracking number has been deactivated");
      }
      if (error.message.includes("expired")) {
        return errorResponse("not_found", "Tracking number has expired");
      }
    }

    // Log unexpected errors
    console.error("Tracking API error:", error);

    return errorResponse("invalid_request", "An error occurred processing your request");
  }
}

/**
 * OPTIONS handler for CORS
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
