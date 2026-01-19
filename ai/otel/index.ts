/**
 * OpenTelemetry Module for NEXUS AI Workflows
 *
 * This module exports all tracing and instrumentation utilities
 * for monitoring Genkit flows and Convex functions.
 *
 * Main Exports:
 * - tracer: Core OpenTelemetry setup and utilities
 * - decorators: Convex function tracing wrappers
 * - instrumentation: Genkit flow instrumentation
 *
 * Usage:
 * ```typescript
 * import { createTracedFlow } from '../otel';
 * import { traceQuery, traceMutation } from '../otel';
 * ```
 */

// Core tracer utilities
export {
  initializeTracer,
  getTracer,
  withSpan,
  traceConvexFunction,
  traceGenkitFlow,
  traceModelCall,
  traceExternalApiCall,
  generateTraceId,
  getCurrentTraceId,
  addSpanEvent,
  setSpanAttribute,
  recordSpanError,
  tracerConfig,
} from './tracer.js';

// Convex function decorators
export {
  traceQuery,
  traceMutation,
  traceAction,
  traceFlow,
  traceLLMCall,
  traceAPI,
  traceBatch,
  getTraceId,
  isTracingEnabled,
  traceLog,
} from './decorators.js';

// Genkit flow instrumentation
export {
  createTracedFlow,
  createTracedAction,
  validateFlowInput,
  validateFlowOutput,
  getTelemetrySummary,
  type FlowContext,
  type FlowExecutionResult,
  type FlowMetadata,
  type LLMCallMetadata,
  type ToolInvocation,
  type AIWorkflowRun,
} from './instrumentation.js';
