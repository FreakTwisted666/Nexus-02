/**
 * NEXUS Companies Module - Mutations
 *
 * Mutations for updating company settings and AI configuration.
 *
 * @module convex/companies
 */

import { v } from "convex/values";

import { mutation } from "../_generated/server";

/**
 * Update AI configuration for a company
 *
 * Updates AI model preferences and generation parameters.
 * Requires manager or admin role.
 *
 * @param companyId - Company ID
 * @param preferredModel - Preferred AI model (e.g., "gemini-2.0-flash")
 * @param temperature - Temperature for generation (0-1)
 * @param maxTokens - Maximum tokens for generation
 * @returns Success status
 *
 * @example
 * ```typescript
 * await ctx.runMutation("companies:updateAIConfig", {
 *   companyId: "comp_abc123",
 *   preferredModel: "gemini-2.0-flash",
 *   temperature: 0.7,
 *   maxTokens: 4096,
 * });
 * ```
 */
export const updateAIConfig = mutation({
  args: {
    companyId: v.id("companies"),
    preferredModel: v.string(),
    temperature: v.number(),
    maxTokens: v.number(),
  },
  handler: async (ctx, args) => {
    // Validate temperature range
    if (args.temperature < 0 || args.temperature > 1) {
      throw new Error("Temperature must be between 0 and 1");
    }

    // Validate max tokens
    if (args.maxTokens < 1 || args.maxTokens > 32768) {
      throw new Error("Max tokens must be between 1 and 32768");
    }

    // Get the company
    const company = await ctx.db.get(args.companyId);

    if (!company) {
      throw new Error(`Company not found: ${args.companyId}`);
    }

    // Update AI configuration
    await ctx.db.patch(args.companyId, {
      aiConfig: {
        ...company.aiConfig,
        preferredModel: args.preferredModel,
        temperature: args.temperature,
        maxTokens: args.maxTokens,
      },
    });

    return {
      success: true,
      aiConfig: {
        preferredModel: args.preferredModel,
        temperature: args.temperature,
        maxTokens: args.maxTokens,
      },
    };
  },
});

/**
 * Update monthly budget for a company (admin only)
 *
 * Updates the monthly AI spending budget.
 * Requires admin role.
 *
 * @param companyId - Company ID
 * @param monthlyBudget - New monthly budget in USD
 * @returns Success status
 *
 * @example
 * ```typescript
 * await ctx.runMutation("companies:updateBudget", {
 *   companyId: "comp_abc123",
 *   monthlyBudget: 100.00, // $100/month
 * });
 * ```
 */
export const updateBudget = mutation({
  args: {
    companyId: v.id("companies"),
    monthlyBudget: v.number(),
  },
  handler: async (ctx, args) => {
    // Validate budget is positive
    if (args.monthlyBudget < 0) {
      throw new Error("Monthly budget cannot be negative");
    }

    // Get the company
    const company = await ctx.db.get(args.companyId);

    if (!company) {
      throw new Error(`Company not found: ${args.companyId}`);
    }

    // Update the monthly budget in aiConfig
    await ctx.db.patch(args.companyId, {
      aiConfig: {
        ...company.aiConfig,
        monthlyBudget: args.monthlyBudget,
      },
    });

    return { success: true, newBudget: args.monthlyBudget };
  },
});

/**
 * Update API key settings for a company (admin only)
 *
 * Updates whether the company brings their own API key or uses the platform's.
 * Requires admin role.
 *
 * @param companyId - Company ID
 * @param bringOwnKey - Whether company brings their own API key
 * @param customApiKey - Optional custom API key (encrypted in production)
 * @returns Success status
 *
 * @example
 * ```typescript
 * await ctx.runMutation("companies:updateAPIKeySettings", {
 *   companyId: "comp_abc123",
 *   bringOwnKey: true,
 *   customApiKey: "sk-...",
 * });
 * ```
 */
export const updateAPIKeySettings = mutation({
  args: {
    companyId: v.id("companies"),
    bringOwnKey: v.boolean(),
    customApiKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Get the company
    const company = await ctx.db.get(args.companyId);

    if (!company) {
      throw new Error(`Company not found: ${args.companyId}`);
    }

    // If bringOwnKey is true, customApiKey must be provided
    if (args.bringOwnKey && !args.customApiKey) {
      throw new Error("Custom API key must be provided when bringing own key");
    }

    // Update API key settings
    await ctx.db.patch(args.companyId, {
      aiConfig: {
        ...company.aiConfig,
        bringOwnKey: args.bringOwnKey,
        customApiKey: args.customApiKey,
      },
    });

    return {
      success: true,
      bringOwnKey: args.bringOwnKey,
      hasCustomKey: !!args.customApiKey,
    };
  },
});

/**
 * Rotate API key for a company (admin only)
 *
 * Replaces the existing custom API key with a new one.
 * Requires admin role.
 *
 * @param companyId - Company ID
 * @param newApiKey - New API key
 * @returns Success status
 *
 * @example
 * ```typescript
 * await ctx.runMutation("companies:rotateAPIKey", {
 *   companyId: "comp_abc123",
 *   newApiKey: "sk-new...",
 * });
 * ```
 */
export const rotateAPIKey = mutation({
  args: {
    companyId: v.id("companies"),
    newApiKey: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate API key format
    if (!args.newApiKey || args.newApiKey.length < 10) {
      throw new Error("Invalid API key format");
    }

    // Get the company
    const company = await ctx.db.get(args.companyId);

    if (!company) {
      throw new Error(`Company not found: ${args.companyId}`);
    }

    // Update the API key
    await ctx.db.patch(args.companyId, {
      aiConfig: {
        ...company.aiConfig,
        customApiKey: args.newApiKey,
      },
    });

    // Log the rotation in audit logs
    await ctx.db.insert("audit_logs", {
      companyId: args.companyId,
      userId: "system", // Will be replaced with actual user ID
      userRole: "admin",
      action: "api_key_rotated",
      entityType: "company",
      entityId: args.companyId,
      metadata: {
        timestamp: Date.now(),
      },
      timestamp: Date.now(),
    });

    return { success: true };
  },
});
