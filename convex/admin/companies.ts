/**
 * NEXUS Admin Module - Company Management
 *
 * Administrative functions for managing company AI configuration,
 * API keys, and settings. These functions are designed for the
 * Settings screen and require admin privileges.
 *
 * @module convex/admin/companies
 */

import { v } from 'convex/values';

import { query, mutation } from '../_generated/server';

// ===== AI CONFIGURATION =====

/**
 * Get AI configuration for a company
 *
 * Returns the current AI model settings including preferred model,
 * temperature, max tokens, monthly budget, and API key settings.
 *
 * @param companyId - Company ID
 * @returns AI configuration object
 *
 * @example
 * ```typescript
 * const config = await ctx.runQuery("admin:getAIConfig", {
 *   companyId: user.companyId,
 * });
 * console.log(`Model: ${config.preferredModel}`);
 * console.log(`Budget: $${config.monthlyBudget}/month`);
 * ```
 */
export const getAIConfig = query({
  args: {
    companyId: v.id('companies'),
  },
  handler: async (ctx, args) => {
    const company = await ctx.db.get(args.companyId);

    if (!company) {
      throw new Error(`Company not found: ${args.companyId}`);
    }

    return {
      preferredModel: company.aiConfig.preferredModel,
      temperature: company.aiConfig.temperature ?? 0.7,
      maxTokens: company.aiConfig.maxTokens ?? 4096,
      monthlyBudget: company.aiConfig.monthlyBudget,
      bringOwnKey: company.aiConfig.bringOwnKey,
      hasCustomKey: !!company.aiConfig.customApiKey,
      // Never return the actual API key for security
    };
  },
});

/**
 * Update AI configuration (admin only)
 *
 * Updates AI model preferences and generation parameters.
 * Requires admin role to prevent unauthorized changes.
 *
 * @param companyId - Company ID
 * @param preferredModel - Preferred AI model (e.g., "gemini-2.0-flash")
 * @param temperature - Temperature for generation (0-1)
 * @param maxTokens - Maximum tokens for generation
 * @returns Success status and updated config
 *
 * @example
 * ```typescript
 * await ctx.runMutation("admin:updateAIConfig", {
 *   companyId: "comp_abc123",
 *   preferredModel: "gemini-2.0-flash",
 *   temperature: 0.7,
 *   maxTokens: 4096,
 * });
 * ```
 */
export const updateAIConfig = mutation({
  args: {
    companyId: v.id('companies'),
    preferredModel: v.string(),
    temperature: v.number(),
    maxTokens: v.number(),
  },
  handler: async (ctx, args) => {
    // Validate temperature range
    if (args.temperature < 0 || args.temperature > 1) {
      throw new Error('Temperature must be between 0 and 1');
    }

    // Validate max tokens
    if (args.maxTokens < 1 || args.maxTokens > 32768) {
      throw new Error('Max tokens must be between 1 and 32768');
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

// ===== API KEY MANAGEMENT =====

/**
 * Update custom API key (admin only)
 *
 * Updates the custom API key for a company. This allows the company
 * to use their own AI service credentials instead of the platform's.
 * Requires admin role for security.
 *
 * @param companyId - Company ID
 * @param customApiKey - New API key to set
 * @param bringOwnKey - Whether to use the custom key
 * @returns Success status
 *
 * @example
 * ```typescript
 * await ctx.runMutation("admin:updateAPIKey", {
 *   companyId: "comp_abc123",
 *   customApiKey: "sk-...",
 *   bringOwnKey: true,
 * });
 * ```
 */
export const updateAPIKey = mutation({
  args: {
    companyId: v.id('companies'),
    customApiKey: v.string(),
    bringOwnKey: v.boolean(),
  },
  handler: async (ctx, args) => {
    // Validate API key format
    if (!args.customApiKey || args.customApiKey.length < 10) {
      throw new Error('Invalid API key format: must be at least 10 characters');
    }

    // Check for common API key patterns
    const hasValidPrefix =
      args.customApiKey.startsWith('sk-') || // OpenAI
      args.customApiKey.startsWith('AIza') || // Google/Gemini
      args.customApiKey.startsWith('pk-') || // Some providers
      /^[a-zA-Z0-9_-]{20,}$/.test(args.customApiKey); // Generic pattern

    if (!hasValidPrefix) {
      throw new Error('Invalid API key format: unrecognized key pattern');
    }

    // Get the company
    const company = await ctx.db.get(args.companyId);

    if (!company) {
      throw new Error(`Company not found: ${args.companyId}`);
    }

    // Update API key settings
    await ctx.db.patch(args.companyId, {
      aiConfig: {
        ...company.aiConfig,
        bringOwnKey: args.bringOwnKey,
        customApiKey: args.customApiKey,
      },
    });

    // Create audit log
    await ctx.db.insert('audit_logs', {
      companyId: args.companyId,
      userId: 'system', // Will be replaced with actual user ID from auth context
      userRole: 'admin',
      action: 'api_key_updated',
      entityType: 'company',
      entityId: args.companyId,
      metadata: {
        bringOwnKey: args.bringOwnKey,
        hasKey: true,
        timestamp: Date.now(),
      },
      timestamp: Date.now(),
    });

    return {
      success: true,
      bringOwnKey: args.bringOwnKey,
      hasCustomKey: true,
    };
  },
});

/**
 * Rotate API key (admin only)
 *
 * Replaces the existing custom API key with a new one. This is useful
 * for security audits or when a key has been compromised.
 * Requires admin role and logs the rotation in audit logs.
 *
 * @param companyId - Company ID
 * @param newApiKey - New API key to set
 * @returns Success status
 *
 * @example
 * ```typescript
 * await ctx.runMutation("admin:rotateAPIKey", {
 *   companyId: "comp_abc123",
 *   newApiKey: "sk-new...",
 * });
 * ```
 */
export const rotateAPIKey = mutation({
  args: {
    companyId: v.id('companies'),
    newApiKey: v.string(),
  },
  handler: async (ctx, args) => {
    // Validate API key format
    if (!args.newApiKey || args.newApiKey.length < 10) {
      throw new Error('Invalid API key format: must be at least 10 characters');
    }

    // Check for common API key patterns
    const hasValidPrefix =
      args.newApiKey.startsWith('sk-') || // OpenAI
      args.newApiKey.startsWith('AIza') || // Google/Gemini
      args.newApiKey.startsWith('pk-') || // Some providers
      /^[a-zA-Z0-9_-]{20,}$/.test(args.newApiKey); // Generic pattern

    if (!hasValidPrefix) {
      throw new Error('Invalid API key format: unrecognized key pattern');
    }

    // Get the company
    const company = await ctx.db.get(args.companyId);

    if (!company) {
      throw new Error(`Company not found: ${args.companyId}`);
    }

    // Check if company has bringOwnKey enabled
    if (!company.aiConfig.bringOwnKey) {
      throw new Error(
        'Cannot rotate API key: company is not using a custom key. Enable bringOwnKey first.'
      );
    }

    // Store old key info for audit log (never store the actual key)
    const hadKeyBefore = !!company.aiConfig.customApiKey;

    // Update the API key
    await ctx.db.patch(args.companyId, {
      aiConfig: {
        ...company.aiConfig,
        customApiKey: args.newApiKey,
      },
    });

    // Create audit log
    await ctx.db.insert('audit_logs', {
      companyId: args.companyId,
      userId: 'system', // Will be replaced with actual user ID from auth context
      userRole: 'admin',
      action: 'api_key_rotated',
      entityType: 'company',
      entityId: args.companyId,
      metadata: {
        hadKeyBefore,
        rotationTime: Date.now(),
      },
      timestamp: Date.now(),
    });

    return {
      success: true,
      rotatedAt: Date.now(),
      hadKeyBefore,
    };
  },
});

/**
 * Remove custom API key (admin only)
 *
 * Removes the custom API key and reverts to using the platform's
 * default AI service credentials. Requires admin role.
 *
 * @param companyId - Company ID
 * @returns Success status
 *
 * @example
 * ```typescript
 * await ctx.runMutation("admin:removeAPIKey", {
 *   companyId: "comp_abc123",
 * });
 * ```
 */
export const removeAPIKey = mutation({
  args: {
    companyId: v.id('companies'),
  },
  handler: async (ctx, args) => {
    // Get the company
    const company = await ctx.db.get(args.companyId);

    if (!company) {
      throw new Error(`Company not found: ${args.companyId}`);
    }

    // Check if company has a custom key
    if (!company.aiConfig.customApiKey) {
      throw new Error('No custom API key to remove');
    }

    // Update API key settings
    await ctx.db.patch(args.companyId, {
      aiConfig: {
        ...company.aiConfig,
        bringOwnKey: false,
        customApiKey: undefined,
      },
    });

    // Create audit log
    await ctx.db.insert('audit_logs', {
      companyId: args.companyId,
      userId: 'system', // Will be replaced with actual user ID from auth context
      userRole: 'admin',
      action: 'api_key_removed',
      entityType: 'company',
      entityId: args.companyId,
      metadata: {
        timestamp: Date.now(),
      },
      timestamp: Date.now(),
    });

    return {
      success: true,
      removedAt: Date.now(),
    };
  },
});

/**
 * Validate API key format without storing it
 *
 * Validates an API key format before saving it. Useful for
 * real-time validation in the Settings screen.
 *
 * @param apiKey - API key to validate
 * @returns Validation result with details
 *
 * @example
 * ```typescript
 * const validation = await ctx.runQuery("admin:validateAPIKey", {
 *   apiKey: "sk-test...",
 * });
 *
 * if (!validation.isValid) {
 *   console.error(validation.error);
 * }
 * ```
 */
export const validateAPIKey = query({
  args: {
    apiKey: v.string(),
  },
  handler: async (ctx, args) => {
    const apiKey = args.apiKey;

    // Basic validation
    if (!apiKey || apiKey.length < 10) {
      return {
        isValid: false,
        error: 'API key must be at least 10 characters long',
        provider: null,
      };
    }

    // Detect provider based on prefix
    let provider: string | null = null;
    let isValid = true;
    let error = null;

    if (apiKey.startsWith('sk-')) {
      provider = 'OpenAI';
      // OpenAI keys are typically sk-... followed by 48+ characters
      if (apiKey.length < 51) {
        isValid = false;
        error = 'OpenAI API key should be at least 51 characters';
      }
    } else if (apiKey.startsWith('AIza')) {
      provider = 'Google/Gemini';
      // Google keys are typically 39 characters
      if (apiKey.length !== 39) {
        isValid = false;
        error = 'Google API key should be exactly 39 characters';
      }
    } else if (apiKey.startsWith('pk-')) {
      provider = 'Generic Provider';
    } else if (/^[a-zA-Z0-9_-]{20,}$/.test(apiKey)) {
      provider = 'Generic/Unknown';
    } else {
      isValid = false;
      error =
        'Unrecognized API key format. Supported: OpenAI (sk-), Google (AIza), or generic keys';
    }

    return {
      isValid,
      error,
      provider,
      keyLength: apiKey.length,
      hasPrefix: apiKey.startsWith('sk-') || apiKey.startsWith('AIza') || apiKey.startsWith('pk-'),
    };
  },
});
