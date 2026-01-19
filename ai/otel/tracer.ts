/**
 * OpenTelemetry Tracer Configuration for NEXUS AI Workflows
 *
 * This module sets up distributed tracing for all Genkit flows and Convex function calls.
 * Traces are exported to Firebase Performance Monitoring via OpenTelemetry protocol.
 *
 * Environment Variables Required:
 * - FIREBASE_PROJECT_ID: Firebase project ID for trace export
 * - OTEL_EXPORTER_OTLP_ENDPOINT: OTLP endpoint (defaults to Firebase Cloud Monitoring)
 * - NODE_ENV: Environment (development, production, test)
 */

import type { Span} from '@opentelemetry/api';
import { trace, context, SpanStatusCode, SpanKind } from '@opentelemetry/api';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-grpc';
import { Resource } from '@opentelemetry/resources';
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';

/**
 * Service name for tracing
 */
const SERVICE_NAME = 'nexus-ai-workflows';

/**
 * Service version
 */
const SERVICE_VERSION = '1.0.0';

/**
 * Initializes the OpenTelemetry tracer provider
 *
 * This sets up the tracer with Firebase Cloud Monitoring as the export destination.
 * Traces will be visible in Firebase Console > Performance > Traces.
 *
 * @param {Object} options - Configuration options
 * @param {string} options.projectId - Firebase project ID
 * @param {string} options.environment - Environment (development, production, test)
 * @returns {Promise<void>}
 */
export async function initializeTracer(options: {
  projectId: string;
  environment?: string;
}): Promise<void> {
  const environment = options.environment || process.env.NODE_ENV || 'development';

  // Create a resource with service information
  const resource = Resource.default().merge(
    new Resource({
      [SemanticResourceAttributes.SERVICE_NAME]: SERVICE_NAME,
      [SemanticResourceAttributes.SERVICE_VERSION]: SERVICE_VERSION,
      [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: environment,
      ['firebase.project_id']: options.projectId,
      ['cloud.provider']: 'gcp',
      ['cloud.platform']: 'gcp_firebase',
    })
  );

  // Create the trace exporter
  // Firebase Cloud Monitoring OTLP endpoint
  const exporter = new OTLPTraceExporter({
    url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'https://monitoring.googleapis.com:443',
    headers: {
      'X-Google-Project-Id': options.projectId,
    },
  });

  // Create the tracer provider
  const provider = new NodeTracerProvider({
    resource,
  });

  // Register the exporter
  provider.addSpanProcessor({
    forceFlush: () => Promise.resolve(),
    shutdown: () => exporter.shutdown(),
    onStart: (span: Span) => {
      // Add default attributes to all spans
      span.setAttribute(SemanticResourceAttributes.SERVICE_NAME, SERVICE_NAME);
      span.setAttribute('service.namespace', 'nexus');
      span.setAttribute('service.version', SERVICE_VERSION);
    },
    onEnd: (span: Span) => {
      exporter.export([span], (result) => {
        if (result.errorCode) {
          console.error('[OpenTelemetry] Export error:', result.errorCode);
        }
      });
    },
  });

  // Register the provider globally
  provider.register();

  console.log(`[OpenTelemetry] Tracer initialized for project: ${options.projectId}`);
  console.log(`[OpenTelemetry] Environment: ${environment}`);
  console.log(`[OpenTelemetry] Service: ${SERVICE_NAME} v${SERVICE_VERSION}`);
}

/**
 * Gets the global tracer instance
 *
 * @param {string} name - Tracer name (defaults to service name)
 * @returns {Tracer} OpenTelemetry tracer instance
 */
export function getTracer(name: string = SERVICE_NAME) {
  return trace.getTracer(name, SERVICE_VERSION);
}

/**
 * Creates a custom span with attributes
 *
 * @param {string} name - Span name
 * @param {Function} fn - Function to execute within the span
 * @param {Object} attributes - Span attributes
 * @returns {Promise<ReturnType>} Result of the function
 */
export async function withSpan<T>(
  name: string,
  fn: () => Promise<T> | T,
  attributes?: Record<string, string | number | boolean | undefined>
): Promise<T> {
  const tracer = getTracer();

  return tracer.startActiveSpan(
    name,
    {
      kind: SpanKind.INTERNAL,
      attributes: {
        ...attributes,
        'code.function': name,
      },
    },
    async (span) => {
      try {
        const result = await fn();
        span.setStatus({ code: SpanStatusCode.OK });
        return result;
      } catch (error) {
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error instanceof Error ? error.message : String(error),
        });
        span.recordException(error instanceof Error ? error : new Error(String(error)));
        throw error;
      } finally {
        span.end();
      }
    }
  );
}

/**
 * Wraps a Convex function call with tracing
 *
 * Creates a span that tracks:
 * - Function name and type (query, mutation, action)
 * - Execution time
 * - Success/failure status
 * - Company ID for multi-tenancy
 *
 * @param {string} functionType - Type of Convex function (query, mutation, action)
 * @param {string} functionName - Name of the function
 * @param {Function} fn - The function to wrap
 * @param {Object} context - Execution context (companyId, userId, etc.)
 * @returns {Promise<ReturnType>} Result of the function
 */
export async function traceConvexFunction<T>(
  functionType: 'query' | 'mutation' | 'action',
  functionName: string,
  fn: () => Promise<T> | T,
  context: {
    companyId?: string;
    userId?: string;
    args?: Record<string, unknown>;
  }
): Promise<T> {
  const spanName = `convex.${functionType}.${functionName}`;

  return withSpan(
    spanName,
    fn,
    {
      'convex.function_type': functionType,
      'convex.function_name': functionName,
      'nexus.company_id': context.companyId || 'unknown',
      'nexus.user_id': context.userId || 'unknown',
      ...(context.args && { 'convex.args': JSON.stringify(context.args) }),
    }
  );
}

/**
 * Creates a span for Genkit flow execution
 *
 * @param {string} flowName - Name of the Genkit flow
 * @param {Function} fn - Flow function to execute
 * @param {Object} context - Flow context
 * @returns {Promise<ReturnType>} Result of the flow
 */
export async function traceGenkitFlow<T>(
  flowName: string,
  fn: () => Promise<T> | T,
  context: {
    companyId?: string;
    userId?: string;
    input?: Record<string, unknown>;
    traceId?: string;
  }
): Promise<T> {
  const spanName = `genkit.flow.${flowName}`;
  const traceId = context.traceId || generateTraceId();

  return withSpan(
    spanName,
    fn,
    {
      'genkit.flow_name': flowName,
      'genkit.trace_id': traceId,
      'nexus.company_id': context.companyId || 'unknown',
      'nexus.user_id': context.userId || 'unknown',
      ...(context.input && { 'genkit.input': JSON.stringify(context.input) }),
    }
  );
}

/**
 * Creates a span for LLM model calls
 *
 * @param {string} modelName - Name of the model (e.g., gemini-2.0-flash-exp)
 * @param {Function} fn - Model call function
 * @param {Object} metadata - Model call metadata
 * @returns {Promise<ReturnType>} Result of the model call
 */
export async function traceModelCall<T>(
  modelName: string,
  fn: () => Promise<T> | T,
  metadata: {
    promptTokens?: number;
    temperature?: number;
    maxTokens?: number;
  }
): Promise<T> {
  const spanName = `llm.call.${modelName}`;

  return withSpan(
    spanName,
    async () => {
      const startTime = Date.now();
      const result = await fn();
      const duration = Date.now() - startTime;

      return result;
    },
    {
      'llm.model_name': modelName,
      'llm.provider': 'google-ai',
      'llm.prompt_tokens': metadata.promptTokens?.toString() || 'unknown',
      'llm.temperature': metadata.temperature?.toString() || '0.3',
      'llm.max_tokens': metadata.maxTokens?.toString() || '2048',
      'llm.invocation_type': 'chat',
    }
  );
}

/**
 * Creates a span for external API calls
 *
 * @param {string} serviceName - Name of the service (e.g., openrouteservice)
 * @param {Function} fn - API call function
 * @param {Object} metadata - Call metadata
 * @returns {Promise<ReturnType>} Result of the API call
 */
export async function traceExternalApiCall<T>(
  serviceName: string,
  fn: () => Promise<T> | T,
  metadata: {
    method?: string;
    endpoint?: string;
  }
): Promise<T> {
  const spanName = `external.http.${serviceName}`;

  return withSpan(
    spanName,
    fn,
    {
      'http.method': metadata.method || 'GET',
      'http.url': metadata.endpoint || 'unknown',
      'http.target': serviceName,
      'peer.service': serviceName,
    }
  );
}

/**
 * Generates a unique trace ID
 *
 * @returns {string} UUID v4 formatted trace ID
 */
export function generateTraceId(): string {
  return `trace_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Extracts the current trace ID from the active span
 *
 * @returns {string | undefined} Current trace ID if a span is active
 */
export function getCurrentTraceId(): string | undefined {
  const currentSpan = trace.getActiveSpan();
  return currentSpan?.spanContext().traceId;
}

/**
 * Adds an event to the current span
 *
 * @param {string} name - Event name
 * @param {Object} attributes - Event attributes
 */
export function addSpanEvent(name: string, attributes?: Record<string, unknown>): void {
  const currentSpan = trace.getActiveSpan();
  if (currentSpan) {
    currentSpan.addEvent(name, attributes);
  }
}

/**
 * Sets an attribute on the current span
 *
 * @param {string} key - Attribute key
 * @param {string | number | boolean | undefined} value - Attribute value
 */
export function setSpanAttribute(key: string, value: string | number | boolean | undefined): void {
  const currentSpan = trace.getActiveSpan();
  if (currentSpan && value !== undefined) {
    currentSpan.setAttribute(key, value);
  }
}

/**
 * Records an error on the current span
 *
 * @param {Error} error - Error to record
 * @param {Object} attributes - Additional error attributes
 */
export function recordSpanError(error: Error, attributes?: Record<string, unknown>): void {
  const currentSpan = trace.getActiveSpan();
  if (currentSpan) {
    currentSpan.recordException(error);
    currentSpan.setStatus({
      code: SpanStatusCode.ERROR,
      message: error.message,
    });
    if (attributes) {
      Object.entries(attributes).forEach(([key, value]) => {
        currentSpan.setAttribute(key, String(value));
      });
    }
  }
}

/**
 * Export tracer configuration for use in other modules
 */
export const tracerConfig = {
  serviceName: SERVICE_NAME,
  serviceVersion: SERVICE_VERSION,
  isInitialized: false,
};

/**
 * Initialize tracer on module load if environment is configured
 */
if (process.env.FIREBASE_PROJECT_ID && process.env.ENABLE_GENKIT_TRACING !== 'false') {
  initializeTracer({
    projectId: process.env.FIREBASE_PROJECT_ID,
    environment: process.env.NODE_ENV || 'development',
  })
    .then(() => {
      tracerConfig.isInitialized = true;
      console.log('[OpenTelemetry] Tracer initialized successfully');
    })
    .catch((error) => {
      console.error('[OpenTelemetry] Failed to initialize tracer:', error);
    });
}
