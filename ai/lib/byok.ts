/**
 * NEXUS Fleet Management Platform
 *
 * BYOK (Bring Your Own Key) Support for AI Flows
 *
 * This module provides utilities for using company-specific API keys
 * instead of the default GEMINI_API_KEY for Genkit AI flows.
 *
 * @module ai/lib/byok
 *
 * USAGE:
 * 1. Company brings their own key (companies.aiConfig.customApiKey)
 * 2. AI flow queries company config before LLM calls
 * 3. If bringOwnKey=true, use company key via direct API call
 * 4. Otherwise use default Genkit instance
 *
 * @example
 * ```typescript
 * import { getApiKeyForCompany, callWithBYOK } from './lib/byok';
 *
 * // In an AI flow:
 * const { companyId } = input;
 * const apiKey = await getApiKeyForCompany(context, companyId);
 *
 * if (apiKey.isCustom) {
 *   // Use direct API call with company key
 *   const response = await callWithBYOK('gemini-2.0-flash-exp', prompt, apiKey.key);
 * } else {
 *   // Use default Genkit instance
 *   const response = await ai.generate({ model: 'gemini-2.0-flash-exp', prompt });
 * }
 * ```
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import type { Content, GenerateContentRequest, Part } from '@google/generative-ai';
import type { ConvexToolContext } from '../tools/convexTools';

/**
 * Request shape for Google AI API
 * Can be a string prompt or a structured content object
 */
type GenerateContentInput = string | GenerateContentRequest;

/**
 * Result type for API key lookup
 */
export interface ApiKeyResult {
  key: string;
  isCustom: boolean;
  source: 'default' | 'company';
}

/**
 * Gets the API key to use for a company
 *
 * Checks if the company has bringOwnKey enabled and returns their custom key.
 * Otherwise returns the default GEMINI_API_KEY.
 *
 * @param context - Convex tool context for querying company data
 * @param companyId - Company ID to check
 * @returns API key result with source indicator
 *
 * @example
 * ```typescript
 * const apiKeyResult = await getApiKeyForCompany(context, 'comp_abc123');
 * if (apiKeyResult.isCustom) {
 *   console.log('Using company custom key');
 * } else {
 *   console.log('Using default key');
 * }
 * ```
 */
export async function getApiKeyForCompany(
  context: ConvexToolContext,
  companyId: string
): Promise<ApiKeyResult> {
  try {
    // Query company configuration
    const company = await context.runQuery('companies:get', { id: companyId });

    if (!company) {
      throw new Error(`Company not found: ${companyId}`);
    }

    const bringOwnKey = company?.aiConfig?.bringOwnKey ?? false;
    const customApiKey = company?.aiConfig?.customApiKey;

    // Validate custom key if BYOK is enabled
    if (bringOwnKey) {
      if (!customApiKey || customApiKey.trim() === '') {
        console.warn(
          `Company ${companyId} has bringOwnKey=true but no customApiKey set. Falling back to default.`
        );
        return {
          key: process.env.GEMINI_API_KEY!,
          isCustom: false,
          source: 'default',
        };
      }

      // Validate custom key format (starts with 'AIza')
      if (!customApiKey.startsWith('AIza')) {
        console.error(
          `Company ${companyId} has invalid customApiKey format. Must start with 'AIza'. Falling back to default.`
        );
        return {
          key: process.env.GEMINI_API_KEY!,
          isCustom: false,
          source: 'default',
        };
      }

      return {
        key: customApiKey,
        isCustom: true,
        source: 'company',
      };
    }

    // Use default key
    return {
      key: process.env.GEMINI_API_KEY!,
      isCustom: false,
      source: 'default',
    };
  } catch (error) {
    console.error('Error fetching company API key config:', error);
    // Fallback to default on error
    return {
      key: process.env.GEMINI_API_KEY!,
      isCustom: false,
      source: 'default',
    };
  }
}

/**
 * Checks if a company should use a custom API key
 *
 * Simplified check that can be used before expensive operations.
 *
 * @param context - Convex tool context
 * @param companyId - Company ID to check
 * @returns true if company has bringOwnKey enabled with valid key
 */
export async function shouldUseCustomKey(
  context: ConvexToolContext,
  companyId: string
): Promise<boolean> {
  try {
    const company = await context.runQuery('companies:get', { id: companyId });

    if (!company) {
      return false;
    }

    const bringOwnKey = company?.aiConfig?.bringOwnKey ?? false;
    const customApiKey = company?.aiConfig?.customApiKey;

    return (
      bringOwnKey &&
      !!customApiKey &&
      customApiKey.trim() !== '' &&
      customApiKey.startsWith('AIza')
    );
  } catch {
    return false;
  }
}

/**
 * Makes a direct AI API call with a specific API key (bypassing Genkit)
 *
 * This allows using company-specific API keys for BYOK support.
 *
 * @param model - Model name (e.g., 'gemini-2.0-flash-exp')
 * @param prompt - Prompt text or array of message parts
 * @param apiKey - Google AI API key to use
 * @param generationConfig - Optional generation parameters
 * @returns AI response with text and usage metadata
 *
 * @example
 * ```typescript
 * const response = await callWithBYOK(
 *   'gemini-2.0-flash-exp',
 *   [{ role: 'user', content: 'Hello, world!' }],
 *   'AIzaSyCompanySpecificKey123'
 * );
 * console.log(response.text);
 * ```
 */
export async function callWithBYOK(
  model: string,
  prompt: string | Array<{ role: string; content: string }>,
  apiKey: string,
  generationConfig?: {
    temperature?: number;
    maxOutputTokens?: number;
    topK?: number;
    topP?: number;
  }
): Promise<{
  text: string;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const aiModel = genAI.getGenerativeModel({ model });

  try {
    const startTime = Date.now();

    // Build request based on prompt type
    let request: GenerateContentInput;

    if (typeof prompt === 'string') {
      request = prompt;
    } else {
      // It's an array of message parts
      const hasSystem = prompt.some((p) => p.role === 'system');
      const hasUser = prompt.some((p) => p.role === 'user');

      if (hasSystem && hasUser) {
        request = {
          systemInstruction: prompt.find((p) => p.role === 'system')?.content || '',
          contents: prompt.filter((p) => p.role !== 'system'),
        };
      } else {
        request = prompt;
      }
    }

    const result = await aiModel.generateContent(request, generationConfig);

    const duration = Date.now() - startTime;
    const responseText = result.response.text();

    return {
      text: responseText,
      usageMetadata: {
        totalTokenCount: result.response.usageMetadata?.totalTokenCount,
      },
    };
  } catch (error) {
    throw new Error(
      `BYOK API call failed: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

/**
 * Enhanced generate function that supports BYOK
 *
 * Wrapper that can replace `ai.generate()` calls in flows to support
 * company-specific API keys.
 *
 * @param context - Convex tool context
 * @param companyId - Company ID for API key lookup
 * @param model - Model name
 * @param prompt - Prompt text or message array
 * @param generationConfig - Optional generation parameters
 * @returns AI response
 *
 * @example
 * ```typescript
 * // In autoDispatchFlow:
 * const { companyId } = input;
 * const prompt = buildOptimizationPrompt(availableDrivers, shipments);
 *
 * const response = await generateWithBYOK(context, companyId, {
 *   model: 'gemini-2.0-flash-exp',
 *   prompt,
 *   temperature: 0.7,
 * });
 * ```
 */
export async function generateWithBYOK(
  context: ConvexToolContext,
  companyId: string,
  options: {
    model: string;
    prompt: string | Array<{ role: string; content: string }>;
    temperature?: number;
    maxOutputTokens?: number;
  }
): Promise<{
  text: string;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}> {
  // Check if company uses custom key
  const apiKeyResult = await getApiKeyForCompany(context, companyId);

  if (apiKeyResult.isCustom) {
    // Use direct API call with company key
    return await callWithBYOK(
      options.model,
      options.prompt,
      apiKeyResult.key,
      {
        temperature: options.temperature,
        maxOutputTokens: options.maxOutputTokens,
      }
    );
  }

  // Use default Genkit instance (standard path)
  const { ai } = await import('../genkit.config');

  // For simple string prompts, convert to message format
  const promptContent = typeof options.prompt === 'string'
    ? options.prompt
    : options.prompt;

  const response = await ai.generate({
    model: options.model,
    prompt: promptContent,
    config: {
      temperature: options.temperature,
      maxOutputTokens: options.maxOutputTokens,
    },
  });

  return {
    text: response.text,
    usageMetadata: {
      totalTokenCount: response.usage?.totalTokenCount,
    },
  };
}

/**
 * BYOK configuration validation result
 */
export interface BYOKValidationResult {
  isValid: boolean;
  hasCustomKey: boolean;
  keyFormatValid: boolean;
  companyId: string;
  errors: string[];
}

/**
 * Validates BYOK configuration for a company
 *
 * Checks if a company's BYOK setup is correct and valid.
 *
 * @param context - Convex tool context
 * @param companyId - Company ID to validate
 * @returns Validation result with details
 */
export async function validateBYOKConfig(
  context: ConvexToolContext,
  companyId: string
): Promise<BYOKValidationResult> {
  const errors: string[] = [];

  try {
    const company = await context.runQuery('companies:get', { id: companyId });

    if (!company) {
      return {
        isValid: false,
        hasCustomKey: false,
        keyFormatValid: false,
        companyId,
        errors: ['Company not found'],
      };
    }

    const bringOwnKey = company?.aiConfig?.bringOwnKey ?? false;
    const customApiKey = company?.aiConfig?.customApiKey;

    if (bringOwnKey) {
      if (!customApiKey || customApiKey.trim() === '') {
        errors.push('bringOwnKey is true but no customApiKey provided');
      }

      if (customApiKey && !customApiKey.startsWith('AIza')) {
        errors.push('customApiKey format invalid: must start with "AIza"');
      }
    }

    return {
      isValid: errors.length === 0,
      hasCustomKey: bringOwnKey,
      keyFormatValid: customApiKey?.startsWith('AIza') ?? false,
      companyId,
      errors,
    };
  } catch (error) {
    return {
      isValid: false,
      hasCustomKey: false,
      keyFormatValid: false,
      companyId,
      errors: [`Validation error: ${error}`],
    };
  }
}

/**
 * Get BYOK statistics for a company
 *
 * Returns information about whether BYOK is enabled and the key format.
 *
 * @param context - Convex tool context
 * @param companyId - Company ID
 * @returns BYOK status information
 */
export async function getBYOKStatus(
  context: ConvexToolContext,
  companyId: string
): Promise<{
  enabled: boolean;
  configured: boolean;
  hasValidKey: boolean;
  keyPrefix: string;
}> {
  try {
    const company = await context.runQuery('companies:get', { id: companyId });

    if (!company) {
      return {
        enabled: false,
        configured: false,
        hasValidKey: false,
        keyPrefix: 'N/A',
      };
    }

    const bringOwnKey = company?.aiConfig?.bringOwnKey ?? false;
    const customApiKey = company?.aiConfig?.customApiKey || '';

    return {
      enabled: bringOwnKey,
      configured: !!customApiKey,
      hasValidKey: bringOwnKey && customApiKey.startsWith('AIza'),
      keyPrefix: customApiKey.substring(0, 7) + '...' + customApiKey.substring(-4),
    };
  } catch {
    return {
      enabled: false,
      configured: false,
      hasValidKey: false,
      keyPrefix: 'N/A',
    };
  }
}

/**
 * Export utilities for use in AI flows
 */
export const byokUtils = {
  getApiKeyForCompany,
  shouldUseCustomKey,
  callWithBYOK,
  generateWithBYOK,
  validateBYOKConfig,
  getBYOKStatus,
};

export default byokUtils;
