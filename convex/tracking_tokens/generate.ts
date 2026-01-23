/**
 * NEXUS Fleet Management Platform
 *
 * Tracking Tokens - Public tracking token generation
 *
 * Generates cryptographically random tracking tokens for customer-facing API.
 * Tokens follow format: NXS-XXXXXXXXX (9 alphanumeric characters)
 *
 * @module convex/tracking_tokens/generate
 */

import { v } from "convex/values";
import { mutation, query } from "../_generated/server";

export const TOKEN_PREFIX = "NXS-";
export const TOKEN_LENGTH = 9;
const TOKEN_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // No I, O, 0, 1 to avoid confusion

/**
 * Generate a cryptographically random tracking token
 * Format: NXS-XXXXXXXXX (e.g., NXS-A3B7C9D2F)
 */
export function generateToken(): string {
  const array = new Uint8Array(TOKEN_LENGTH);
  crypto.getRandomValues(array);

  let token = TOKEN_PREFIX;
  for (let i = 0; i < TOKEN_LENGTH; i++) {
    token += TOKEN_CHARSET[array[i] % TOKEN_CHARSET.length];
  }
  return token;
}

/**
 * Generate a new tracking token for a shipment
 * Creates a tracking_tokens record and returns the token
 *
 * Usage: Called when a shipment is created
 */
export const generate = mutation({
  args: {
    shipmentId: v.id("shipments"),
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    // Verify the shipment exists and belongs to the company
    const shipment = await ctx.db.get(args.shipmentId);
    if (!shipment) {
      throw new Error("Shipment not found");
    }
    if (shipment.companyId !== args.companyId) {
      throw new Error("Shipment does not belong to this company");
    }

    // Check if a token already exists for this shipment
    const existingTokens = await ctx.db
      .query("tracking_tokens")
      .withIndex("by_shipment", (q) => q.eq("shipmentId", args.shipmentId))
      .collect();

    if (existingTokens.length > 0) {
      const activeToken = existingTokens.find((t) => t.active);
      if (activeToken) {
        return { token: activeToken.token, isNew: false };
      }
    }

    // Generate a unique token (retry on collision)
    let token: string;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      token = generateToken();
      const existing = await ctx.db
        .query("tracking_tokens")
        .withIndex("by_token", (q) => q.eq("token", token))
        .first();

      if (!existing) break;
      attempts++;
    } while (attempts < maxAttempts);

    if (attempts >= maxAttempts) {
      throw new Error("Failed to generate unique token after multiple attempts");
    }

    // Create the tracking token record
    const tokenId = await ctx.db.insert("tracking_tokens", {
      shipmentId: args.shipmentId,
      token,
      companyId: args.companyId,
      active: true,
      createdAt: Date.now(),
    });

    return { token, isNew: true, tokenId };
  },
});

/**
 * Revoke a tracking token (deactivate without deleting)
 */
export const revoke = mutation({
  args: {
    tokenId: v.id("tracking_tokens"),
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const token = await ctx.db.get(args.tokenId);
    if (!token) {
      throw new Error("Tracking token not found");
    }
    if (token.companyId !== args.companyId) {
      throw new Error("Token does not belong to this company");
    }

    await ctx.db.patch(args.tokenId, { active: false });
    return { success: true };
  },
});

/**
 * List all tracking tokens for a company
 */
export const listByCompany = query({
  args: {
    companyId: v.id("companies"),
    includeInactive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let q = ctx.db
      .query("tracking_tokens")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId));

    if (!args.includeInactive) {
      // Filter active tokens only
      const tokens = await q.collect();
      return tokens.filter((t) => t.active);
    }

    return await q.collect();
  },
});

/**
 * Get tracking token by shipment ID
 */
export const getByShipment = query({
  args: {
    shipmentId: v.id("shipments"),
  },
  handler: async (ctx, args) => {
    const tokens = await ctx.db
      .query("tracking_tokens")
      .withIndex("by_shipment", (q) => q.eq("shipmentId", args.shipmentId))
      .collect();

    // Return the first active token, or the first token if none are active
    const activeToken = tokens.find((t) => t.active);
    return activeToken || tokens[0] || null;
  },
});
