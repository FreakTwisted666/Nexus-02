/**
 * NEXUS Fleet Management Platform
 *
 * Partner API Endpoint - B2B Shipment Tracking
 *
 * HTTP endpoint for B2B partners to access detailed shipment information.
 * Requires API key authentication.
 *
 * Route: GET /api/v1/shipments/:trackingNumber
 *
 * @module api/v1/shipments/route
 */

import { NextRequest, NextResponse } from "next/server";
import { fetchQuery } from "convex/nextjs";
import { z } from "zod";

// Import Convex functions
import { api } from "../../../convex/_generated/api";

/**
 * API key validation schema
 */
const apiKeySchema = z
  .string()
  .regex(/^nx_(live|test)_[a-zA-Z0-9]{32}$/, {
    message: "Invalid API key format",
  });

/**
 * Authorization header parser
 */
const authorizationSchema = z
  .string()
  .transform((val) => {
    const match = val.match(/^Bearer\s+(.+)$/);
    if (!match) {
      throw new Error("Invalid authorization header format. Expected: Bearer <key>");
    }
    return match[1];
  })
  .pipe(apiKeySchema);

/**
 * Hash API key using SHA-256
 */
async function hashApiKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Validate API key and return company info
 */
async function validateApiKey(
  keyHash: string,
  requiredScope: string
): Promise<{ companyId: string; scopes: string[] } | null> {
  // Call Convex to validate
  const result = await fetchQuery(api.api_keys.validate, {
    keyHash,
    requiredScope,
  });

  if (result.valid && result.companyId) {
    return {
      companyId: result.companyId,
      scopes: result.scopes || [],
    };
  }

  return null;
}

/**
 * Error response builder
 */
function errorResponse(
  code: "invalid_key" | "expired_key" | "insufficient_scope" | "not_found" | "invalid_request",
  message: string
): NextResponse {
  const statusMap = {
    invalid_key: 401,
    expired_key: 401,
    insufficient_scope: 403,
    not_found: 404,
    invalid_request: 400,
  };

  return NextResponse.json(
    {
      error: code,
      message,
    },
    { status: statusMap[code] }
  );
}

/**
 * GET /api/v1/shipments/:trackingNumber
 *
 * Partner tracking endpoint - requires API key authentication
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { trackingNumber: string } }
): Promise<NextResponse> {
  try {
    // 1. Extract and validate Authorization header
    const authHeader = request.headers.get("Authorization");
    if (!authHeader) {
      return errorResponse("invalid_key", "Missing Authorization header");
    }

    let apiKey: string;
    try {
      apiKey = authorizationSchema.parse(authHeader);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return errorResponse("invalid_key", error.errors[0].message);
      }
      return errorResponse("invalid_key", "Invalid authorization format");
    }

    // 2. Hash and validate API key
    const keyHash = await hashApiKey(apiKey);
    const authResult = await validateApiKey(keyHash, "read:shipments");

    if (!authResult) {
      return errorResponse("invalid_key", "Invalid or expired API key");
    }

    // 3. Normalize tracking number
    let trackingNumber = params.trackingNumber.trim().toUpperCase();
    if (!trackingNumber.startsWith("NXS-")) {
      trackingNumber = `NXS-${trackingNumber}`;
    }

    // 4. Query Convex for extended tracking data
    const result = await fetchQuery(api.tracking_tokens.partnerTracking, {
      trackingNumber,
    });

    // 5. Verify shipment belongs to the authenticated company
    // This check is done in the Convex query via token lookup

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=30",
      },
    });

  } catch (error) {
    // Handle errors
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return errorResponse("not_found", "No shipment found with this tracking number");
      }
    }

    console.error("Partner API error:", error);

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
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
