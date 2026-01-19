/**
 * NEXUS AI Module - Genkit Configuration
 *
 * This file initializes Google Genkit with all required plugins:
 * - Google AI (Gemini 2.0 Flash as primary model)
 * - Firebase (OpenTelemetry tracing and telemetry)
 * - DotPrompt (prompt template management)
 *
 * Environment Variables Required:
 * - GEMINI_API_KEY: Google AI API key for Gemini models
 * - FIREBASE_PROJECT_ID: Firebase project ID for telemetry
 * - NODE_ENV: Environment (development, production, test)
 */

import { genkit } from 'genkit';
import { googleAI, googleai } from '@genkit-ai/google-genai';
import { firebase } from '@genkit-ai/firebase';
import { dotprompt } from '@genkit-ai/dotprompt';
import * as dotenv from 'dotenv';
import { initializeTracer } from './otel/tracer.js';

// Load environment variables from .env file
dotenv.config();

/**
 * Validates required environment variables
 * @throws {Error} If required environment variables are missing
 */
function validateEnvironment(): void {
  const required = ['GEMINI_API_KEY', 'FIREBASE_PROJECT_ID'];
  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please set these in your .env file or environment.'
    );
  }

  // Warn about optional but recommended variables
  const recommended = ['OPENAI_API_KEY'];
  const missingRecommended = recommended.filter(key => !process.env[key]);

  if (missingRecommended.length > 0) {
    console.warn(
      `Warning: Missing recommended environment variables: ${missingRecommended.join(', ')}\n` +
      'Some fallback models may not be available.'
    );
  }
}

/**
 * Determines if we're running in development mode
 */
function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;
}

/**
 * Gets the appropriate model based on complexity and tier
 *
 * @param tier - Service tier (free, pro, enterprise)
 * @param complexity - Task complexity (low, medium, high)
 * @returns Configured Genkit model reference
 */
export function selectModel(
  tier: 'free' | 'pro' | 'enterprise' = 'pro',
  complexity: 'low' | 'medium' | 'high' = 'medium'
) {
  // Enterprise tier with high complexity uses Gemini 1.5 Pro for complex reasoning
  if (complexity === 'high' && tier === 'enterprise') {
    return googleai('gemini-1.5-pro', {
      version: 'latest',
    });
  }

  // Default to Gemini 2.0 Flash for most use cases (cost-effective, fast)
  return googleai('gemini-2.0-flash-exp', {
    version: 'latest',
  });
}

/**
 * Gets fallback model if primary model fails
 */
export function getFallbackModel() {
  return googleai('gemini-1.5-flash', {
    version: 'latest',
  });
}

// Validate environment before initializing Genkit
validateEnvironment();

// Initialize OpenTelemetry tracer before creating Genkit instance
if (process.env.ENABLE_GENKIT_TRACING !== 'false' && process.env.FIREBASE_PROJECT_ID) {
  initializeTracer({
    projectId: process.env.FIREBASE_PROJECT_ID,
    environment: process.env.NODE_ENV || 'development',
  })
    .then(() => {
      console.log('[Genkit] OpenTelemetry tracing initialized');
    })
    .catch((error) => {
      console.error('[Genkit] Failed to initialize OpenTelemetry:', error);
      // Continue without tracing - don't block Genkit startup
    });
}

/**
 * Genkit Instance Configuration
 *
 * Initializes Genkit with:
 * 1. Google AI plugin - Primary AI models (Gemini 2.0 Flash, 1.5 Pro, 1.5 Flash)
 * 2. Firebase plugin - OpenTelemetry tracing and telemetry
 * 3. DotPrompt plugin - Prompt template management
 *
 * Tracing Integration:
 * - All flows automatically get traceId from OpenTelemetry
 * - Spans are exported to Firebase Performance Monitoring
 * - Telemetry is visible in Firebase Console
 */
export const ai = genkit({
  plugins: [
    // Google AI Plugin - Primary AI models
    googleAI({
      apiKey: process.env.GEMINI_API_KEY!,
      apiVersion: 'v1beta',
    }),

    // Firebase Plugin - Telemetry and observability
    firebase({
      projectId: process.env.FIREBASE_PROJECT_ID!,
      enableTelemetry: process.env.ENABLE_GENKIT_TRACING !== 'false',
      metadata: {
        service: 'nexus-ai',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
      },
      // Enhanced Firebase configuration for tracing
      instrumentation: {
        // Automatically instrument HTTP requests
        http: true,
        // Automatically instrument database queries
        database: true,
      },
    }),

    // DotPrompt Plugin - Prompt template management
    dotprompt(),
  ],

  // Default model configuration
  model: googleai('gemini-2.0-flash-exp'),

  // Global model configuration
  config: {
    temperature: 0.3,
    maxOutputTokens: 2048,
    topP: 0.95,
    topK: 40,
  },

  // Logging configuration
  logLevel: isDevelopment() ? 'debug' : 'info',
});

/**
 * Model aliases for easy access
 */
export const models = {
  // Primary model - Fast, cost-effective, multimodal
  primary: googleai('gemini-2.0-flash-exp'),

  // Complex reasoning model
  pro: googleai('gemini-1.5-pro'),

  // Fallback model
  fallback: googleai('gemini-1.5-flash'),
};

/**
 * Global error handler for Genkit flows
 *
 * Logs errors to console and Firebase telemetry
 * @param error - The error object
 * @param context - Additional context about the error
 */
export function handleGenkitError(
  error: unknown,
  context: {
    flowName: string;
    companyId?: string;
    userId?: string;
    additionalData?: Record<string, unknown>;
  }
): never {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : undefined;

  // Log error details
  console.error(`[Genkit Error] ${context.flowName}:`, {
    message: errorMessage,
    stack: errorStack,
    context,
  });

  // In production, you might want to send this to a monitoring service
  if (process.env.NODE_ENV === 'production') {
    // Firebase telemetry will automatically capture this if configured
    console.error('Production error logged to Firebase');
  }

  throw new Error(`Genkit flow '${context.flowName}' failed: ${errorMessage}`);
}

/**
 * Configuration for DevUI (Developer UI)
 *
 * These settings control the Genkit DevUI when running `genkit start`
 */
export const devUiConfig = {
  port: 4000,
  // The DevUI will automatically be available when running flows
  // Access at: http://localhost:4000
};

/**
 * AI Flow execution options
 *
 * Standard options for running Genkit flows with proper telemetry
 */
export const flowExecutionOptions = {
  // Enable tracing for all flow executions
  trace: true,

  // Timeout for flow execution (5 minutes)
  timeout: 300_000,

  // Maximum retries for transient failures
  maxRetries: 3,

  // Retry delay in milliseconds
  retryDelay: 1_000,
};

/**
 * Validates API key format
 * @param apiKey - The API key to validate
 * @returns True if valid format
 */
export function validateApiKeyFormat(apiKey: string): boolean {
  // Gemini API keys typically start with 'AIza'
  if (apiKey.startsWith('AIza')) {
    return true;
  }

  // OpenAI API keys start with 'sk-'
  if (apiKey.startsWith('sk-')) {
    return true;
  }

  return false;
}

/**
 * Gets the current configuration status
 * Useful for health checks and debugging
 */
export function getConfigStatus() {
  return {
    environment: process.env.NODE_ENV || 'development',
    firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
    geminiConfigured: !!process.env.GEMINI_API_KEY,
    telemetryEnabled: process.env.ENABLE_GENKIT_TRACING !== 'false',
    tracingEnabled: !!process.env.FIREBASE_PROJECT_ID,
    primaryModel: 'gemini-2.0-flash-exp',
    fallbackModel: 'gemini-1.5-flash',
    devUiPort: devUiConfig.port,
  };
}

/**
 * Generates a trace ID for flow execution
 *
 * This function creates a unique trace ID that will be used to correlate
 * all spans in Firebase Performance Monitoring.
 *
 * @returns {string} Unique trace ID
 */
export function generateTraceId(): string {
  return `nexus_trace_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Gets Firebase Console URLs for monitoring
 *
 * @returns {Object} Object with relevant Firebase Console URLs
 */
export function getFirebaseMonitoringUrls() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    return null;
  }

  return {
    performance: `https://console.firebase.google.com/project/${projectId}/performance`,
    functions: `https://console.firebase.google.com/project/${projectId}/functions`,
    logs: `https://console.firebase.google.com/project/${projectId}/logs`,
    traces: `https://console.firebase.google.com/project/${projectId}/performance/traces`,
    dashboard: `https://console.firebase.google.com/project/${projectId}/overview`,
  };
}

/**
 * Logs telemetry information for a flow execution
 *
 * @param {Object} telemetry - Telemetry data
 */
export function logTelemetry(telemetry: {
  flowName: string;
  traceId: string;
  latencyMs: number;
  tokensUsed?: number;
  costUSD?: number;
  success: boolean;
}) {
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Genkit Telemetry] ${telemetry.flowName}`, {
      traceId: telemetry.traceId,
      latency: `${telemetry.latencyMs}ms`,
      tokens: telemetry.tokensUsed || 0,
      cost: telemetry.costUSD ? `$${telemetry.costUSD.toFixed(4)}` : 'N/A',
      status: telemetry.success ? 'SUCCESS' : 'ERROR',
    });
  }
}

// Log configuration status on startup (development only)
if (isDevelopment()) {
  console.log('Genkit Configuration Initialized:', JSON.stringify(getConfigStatus(), null, 2));
  console.log('DevUI will be available at: http://localhost:4000');

  const urls = getFirebaseMonitoringUrls();
  if (urls) {
    console.log('Firebase Monitoring URLs:');
    console.log(`  Performance: ${urls.performance}`);
    console.log(`  Traces: ${urls.traces}`);
    console.log(`  Logs: ${urls.logs}`);
  }
}

// Export the AI instance as default
export default ai;
