/**
 * NEXUS Fleet Management Platform
 *
 * API Keys Management - B2B Partner Authentication
 *
 * Handles creation, validation, and revocation of API keys for external partners.
 * Keys are hashed using bcrypt before storage.
 *
 * @module convex/api_keys/mutations
 */

import { v } from "convex/values";
import { mutation, query } from "../_generated/server";

const KEY_PREFIX = "nx_live_"; // Production keys
const TEST_KEY_PREFIX = "nx_test_"; // Test keys
const KEY_LENGTH = 32; // Random portion length
const KEY_CHARSET =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/**
 * Generate a cryptographically random API key
 * Format: nx_live_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
 */
function generateApiKey(): { key: string; prefix: string } {
  const array = new Uint8Array(KEY_LENGTH);
  crypto.getRandomValues(array);

  let key = KEY_PREFIX;
  for (let i = 0; i < KEY_LENGTH; i++) {
    key += KEY_CHARSET[array[i] % KEY_CHARSET.length];
  }

  // Extract prefix for identification (first 12 chars: nx_live_XXXX)
  const prefix = key.slice(0, 12);

  return { key, prefix };
}

/**
 * Simple hash function for API keys
 * In production, use bcrypt on the edge/HTTP layer
 * This is a placeholder that uses SHA-256 for demonstration
 */
async function hashApiKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Available API key scopes
 */
export const API_SCOPES = {
  READ_TRACKING: "read:tracking",
  READ_SHIPMENTS: "read:shipments",
  WRITE_SHIPMENTS: "write:shipments",
} as const;

/**
 * Create a new API key for a company
 * Returns the full key (shown only once) and stores the hash
 */
export const create = mutation({
  args: {
    companyId: v.id("companies"),
    name: v.string(),
    scopes: v.array(v.string()),
    expiresInDays: v.optional(v.number()),
    createdBy: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate scopes - must have at least one scope
    if (args.scopes.length === 0) {
      throw new Error("At least one scope must be provided");
    }

    const validScopes = Object.values(API_SCOPES);
    for (const scope of args.scopes) {
      if (!validScopes.includes(scope)) {
        throw new Error(`Invalid scope: ${scope}`);
      }
    }

    // Generate the API key
    const { key, prefix } = generateApiKey();

    // Hash the key for storage
    const keyHash = await hashApiKey(key);

    // Calculate expiration
    const expiresAt = args.expiresInDays
      ? Date.now() + args.expiresInDays * 24 * 60 * 60 * 1000
      : undefined;

    // Store the API key record
    const keyId = await ctx.db.insert("api_keys", {
      companyId: args.companyId,
      name: args.name,
      keyHash,
      keyPrefix: prefix,
      scopes: args.scopes,
      active: true,
      expiresAt,
      createdBy: args.createdBy,
      createdAt: Date.now(),
    });

    return {
      keyId,
      key, // Full key - returned only once!
      prefix,
      scopes: args.scopes,
      expiresAt,
    };
  },
});

/**
 * List all API keys for a company
 */
export const list = query({
  args: {
    companyId: v.id("companies"),
    includeInactive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    let q = ctx.db
      .query("api_keys")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId));

    const keys = await q.collect();

    // Return keys without sensitive data
    return keys
      .filter((k) => args.includeInactive || k.active)
      .map((k) => ({
        id: k._id,
        name: k.name,
        keyPrefix: k.keyPrefix,
        scopes: k.scopes,
        active: k.active,
        expiresAt: k.expiresAt,
        lastUsedAt: k.lastUsedAt,
        createdAt: k.createdAt,
        // Never return the key hash or full key
      }));
  },
});

/**
 * Get a single API key by ID
 */
export const get = query({
  args: {
    keyId: v.id("api_keys"),
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const key = await ctx.db.get(args.keyId);

    if (!key || key.companyId !== args.companyId) {
      return null;
    }

    return {
      id: key._id,
      name: key.name,
      keyPrefix: key.keyPrefix,
      scopes: key.scopes,
      active: key.active,
      expiresAt: key.expiresAt,
      lastUsedAt: key.lastUsedAt,
      createdAt: key.createdAt,
    };
  },
});

/**
 * Revoke (deactivate) an API key
 */
export const revoke = mutation({
  args: {
    keyId: v.id("api_keys"),
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const key = await ctx.db.get(args.keyId);

    if (!key) {
      throw new Error("API key not found");
    }

    if (key.companyId !== args.companyId) {
      throw new Error("API key does not belong to this company");
    }

    await ctx.db.patch(args.keyId, { active: false });

    return { success: true };
  },
});

/**
 * Validate an API key against its hash
 * Called by HTTP layer before processing requests
 *
 * NOTE: In production, validation should happen at the HTTP edge layer
 * using a fast lookup (e.g., Redis) before hitting Convex
 */
export const validate = query({
  args: {
    keyHash: v.string(),
    requiredScope: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const key = await ctx.db
      .query("api_keys")
      .withIndex("by_hash", (q) => q.eq("keyHash", args.keyHash))
      .first();

    if (!key) {
      return { valid: false, reason: "Invalid API key" };
    }

    if (!key.active) {
      return { valid: false, reason: "API key has been revoked" };
    }

    if (key.expiresAt && key.expiresAt < Date.now()) {
      return { valid: false, reason: "API key has expired" };
    }

    if (args.requiredScope && !key.scopes.includes(args.requiredScope)) {
      return {
        valid: false,
        reason: `API key lacks required scope: ${args.requiredScope}`,
      };
    }

    // Update last used timestamp
    await ctx.db.patch(key._id, { lastUsedAt: Date.now() });

    return {
      valid: true,
      companyId: key.companyId,
      scopes: key.scopes,
    };
  },
});

/**
 * Update last used timestamp (for HTTP layer to call after successful auth)
 */
export const updateLastUsed = mutation({
  args: {
    keyHash: v.string(),
  },
  handler: async (ctx, args) => {
    const key = await ctx.db
      .query("api_keys")
      .withIndex("by_hash", (q) => q.eq("keyHash", args.keyHash))
      .first();

    if (key) {
      await ctx.db.patch(key._id, { lastUsedAt: Date.now() });
    }

    return { success: true };
  },
});
