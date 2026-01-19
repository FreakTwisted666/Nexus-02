/**
 * AI Utility Functions
 *
 * Common helper functions used across Genkit flows
 */

import { z } from 'zod';

// Re-export the logger from convex/lib for AI flows
export { createLogger, Logger, LogLevel, type LoggerOptions, type LogMetadata, log } from '../../convex/lib/logger';

/**
 * Standard response wrapper for Genkit flows
 */
export const FlowResponseSchema = z.object({
  success: z.boolean(),
  data: z.optional(z.any()),
  error: z.optional(z.string()),
  metadata: z.object({
    flowName: z.string(),
    model: z.string(),
    tokensUsed: z.optional(z.object({
      input: z.number(),
      output: z.number(),
      total: z.number(),
    })),
    costUSD: z.optional(z.number()),
    latencyMs: z.number(),
    timestamp: z.number(),
  }),
});

export type FlowResponse = z.infer<typeof FlowResponseSchema>;

/**
 * Creates a standard success response
 */
export function createSuccessResponse<T>(
  flowName: string,
  model: string,
  data: T,
  metadata?: {
    tokensUsed?: { input: number; output: number; total: number };
    costUSD?: number;
    latencyMs: number;
  }
): FlowResponse {
  return {
    success: true,
    data,
    metadata: {
      flowName,
      model,
      timestamp: Date.now(),
      ...metadata,
    },
  };
}

/**
 * Creates a standard error response
 */
export function createErrorResponse(
  flowName: string,
  model: string,
  error: string
): FlowResponse {
  return {
    success: false,
    error,
    metadata: {
      flowName,
      model,
      timestamp: Date.now(),
      latencyMs: 0,
    },
  };
}

/**
 * Calculates estimated cost for Gemini models
 * Based on Google AI pricing (as of 2025)
 */
export function calculateGeminiCost(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing: Record<string, { input: number; output: number }> = {
    'gemini-2.0-flash-exp': { input: 0.075, output: 0.3 }, // per 1M tokens
    'gemini-1.5-pro': { input: 1.25, output: 5.0 },
    'gemini-1.5-flash': { input: 0.075, output: 0.3 },
  };

  const rates = pricing[model] || pricing['gemini-2.0-flash-exp'];

  const inputCost = (inputTokens / 1_000_000) * rates.input;
  const outputCost = (outputTokens / 1_000_000) * rates.output;

  return inputCost + outputCost;
}

/**
 * Truncates text to fit within token limits
 * Rough estimate: 1 token ≈ 4 characters
 */
export function truncateForTokens(text: string, maxTokens: number): string {
  const maxChars = maxTokens * 4;

  if (text.length <= maxChars) {
    return text;
  }

  return text.slice(0, maxChars - 3) + '...';
}

/**
 * Delays execution for a specified time
 */
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retries a function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxRetries - 1) {
        throw error;
      }

      const delayMs = baseDelay * Math.pow(2, attempt);
      console.warn(`Retry attempt ${attempt + 1}/${maxRetries} after ${delayMs}ms`);
      await delay(delayMs);
    }
  }

  throw new Error('Max retries exceeded');
}

/**
 * Validates GPS coordinates
 */
export function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Calculates distance between two coordinates using Haversine formula
 * Returns distance in meters
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Formats a date as ISO string
 */
export function formatDate(date: Date): string {
  return date.toISOString();
}

/**
 * Parses a date from ISO string
 */
export function parseDate(dateString: string): Date {
  return new Date(dateString);
}

/**
 * Sanitizes user input to prevent injection attacks
 */
export function sanitizeInput(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Generates a unique ID
 */
export function generateId(prefix: string = ''): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 9);
  return prefix ? `${prefix}_${timestamp}_${random}` : `${timestamp}_${random}`;
}

/**
 * Validates email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validates phone number format (Philippines)
 */
export function isValidPhoneNumber(phone: string): boolean {
  // Philippine phone numbers: +63XXX XXX XXXX or 09XX XXX XXXX
  const phoneRegex = /^(\+63|0)[0-9]{10}$/;
  return phoneRegex.test(phone.replace(/[\s-]/g, ''));
}

/**
 * Formats currency in Philippine Peso
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(amount);
}

/**
 * Formats a duration in seconds to human-readable string
 */
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

/**
 * Formats a distance in meters to human-readable string
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

/**
 * Clamps a number between min and max values
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Rounds a number to a specified number of decimal places
 */
export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}
