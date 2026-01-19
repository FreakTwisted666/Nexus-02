# NEXUS AI Workflows - Monitoring & Tracing Guide

## Overview

This guide explains how to set up and use OpenTelemetry tracing and Firebase monitoring for NEXUS AI workflows. All Genkit flows are automatically traced with distributed tracing, allowing you to monitor performance, debug issues, and optimize costs.

## Table of Contents

1. [Setup](#setup)
2. [Configuration](#configuration)
3. [Viewing Traces](#viewing-traces)
4. [Tracing in Your Flows](#tracing-in-your-flows)
5. [Monitoring Queries](#monitoring-queries)
6. [Troubleshooting](#troubleshooting)
7. [Best Practices](#best-practices)

## Setup

### Prerequisites

1. **Firebase Project**: Create a Firebase project at https://console.firebase.google.com/
2. **Enable Firebase Performance Monitoring**: In your Firebase project, enable Performance Monitoring
3. **Google Cloud Project**: Firebase creates a Google Cloud project automatically
4. **Authentication**: Ensure your environment has access to Firebase

### Installation

OpenTelemetry dependencies are already installed in the AI module:

```bash
cd ai
npm install @opentelemetry/api @opentelemetry/sdk-node @opentelemetry/exporter-trace-otlp-grpc @opentelemetry/resources @opentelemetry/semantic-conventions
```

### Environment Configuration

Create a `.env` file in the `ai/` directory:

```bash
# Required
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXX
FIREBASE_PROJECT_ID=nexus-fleet-prod

# Optional (with defaults shown)
NODE_ENV=development
ENABLE_GENKIT_TRACING=true
OTEL_EXPORTER_OTLP_ENDPOINT=https://monitoring.googleapis.com:443
```

**Important**: Never commit your `.env` file to version control. Add it to `.gitignore`.

## Configuration

### Automatic Initialization

OpenTelemetry tracing is initialized automatically when the AI module starts:

```typescript
// genkit.config.ts
import { initializeTracer } from './otel/tracer.js';

if (process.env.ENABLE_GENKIT_TRACING !== 'false' && process.env.FIREBASE_PROJECT_ID) {
  initializeTracer({
    projectId: process.env.FIREBASE_PROJECT_ID,
    environment: process.env.NODE_ENV || 'development',
  });
}
```

### Tracer Components

The AI module includes three main tracing components:

1. **`ai/otel/tracer.ts`** - Core OpenTelemetry setup
   - Initializes the tracer provider
   - Exports traces to Firebase Cloud Monitoring
   - Provides utility functions for creating spans

2. **`ai/otel/decorators.ts`** - Convex function wrappers
   - Automatic tracing for queries, mutations, and actions
   - Span creation with company/user context
   - Error recording and status tracking

3. **`ai/otel/instrumentation.ts`** - Genkit flow instrumentation
   - Flow execution tracking
   - LLM call monitoring with token usage
   - Tool invocation logging
   - Cost calculation

## Viewing Traces

### Firebase Console

Traces are exported to Firebase Performance Monitoring and can be viewed in the Firebase Console:

1. Navigate to: https://console.firebase.google.com/
2. Select your project (e.g., `nexus-fleet-prod`)
3. Go to **Performance** > **Traces**
4. Filter by service name: `nexus-ai-workflows`

### Trace Attributes

Each trace includes the following attributes:

**Flow-Level Attributes:**
- `genkit.flow.name` - Name of the Genkit flow
- `genkit.trace_id` - Unique trace identifier
- `nexus.company_id` - Company ID for multi-tenancy
- `nexus.user_id` - User ID who triggered the flow
- `genkit.flow.status` - Status (success, error, timeout)

**LLM Call Attributes:**
- `llm.model_name` - Model used (e.g., gemini-2.0-flash-exp)
- `llm.provider` - Provider (google-ai)
- `llm.prompt_tokens` - Number of input tokens
- `llm.temperature` - Temperature setting
- `llm.max_tokens` - Maximum output tokens
- `genkit.llm.call_count` - Number of LLM calls in flow

**Convex Function Attributes:**
- `convex.function_type` - Type (query, mutation, action)
- `convex.function_name` - Function name
- `nexus.company_id` - Company ID
- `nexus.user_id` - User ID

### Trace Timeline

Each trace shows a timeline of:

1. **Flow Execution** - Total flow duration
2. **LLM Calls** - Individual model calls with latency
3. **Tool Invocations** - Function calls with parameters
4. **External API Calls** - HTTP requests (OpenRouteService, etc.)
5. **Convex Operations** - Database queries and mutations

## Tracing in Your Flows

### Automatic Tracing

All Genkit flows defined with `createTracedFlow()` are automatically traced:

```typescript
import { createTracedFlow } from '../otel/instrumentation';
import { z } from 'zod';

const AutoDispatchInputSchema = z.object({
  companyId: z.string(),
  timeWindow: z.string(),
});

export const autoDispatchFlow = createTracedFlow(
  'autoDispatch',
  async (input, context) => {
    // Your flow logic here
    return { recommendations: [] };
  }
);
```

### Manual Tracing

For custom tracing, use the tracer utilities:

```typescript
import { withSpan, setSpanAttribute, addSpanEvent } from '../otel/tracer';

async function myCustomFunction() {
  return withSpan('custom.operation', async () => {
    // Your code here
    setSpanAttribute('custom.attr', 'value');
    addSpanEvent('custom.event', { key: 'value' });
    return result;
  });
}
```

### Convex Function Tracing

Use decorators for automatic Convex function tracing:

```typescript
import { traceQuery, traceMutation, traceAction } from '../otel/decorators';

// Query
export const getShipments = traceQuery('getShipments', async (ctx, args) => {
  return await ctx.runQuery('shipments:list', args);
});

// Mutation
export const updateShipment = traceMutation('updateShipment', async (ctx, args) => {
  return await ctx.runMutation('shipments:update', args);
});

// Action (with Genkit flow)
export const runAutoDispatch = traceAction('runAutoDispatch', async (ctx, args) => {
  const result = await autoDispatchFlow(args, {
    companyId: args.companyId,
    userId: ctx.userId,
    runQuery: ctx.runQuery.bind(ctx),
    runMutation: ctx.runMutation.bind(ctx),
  });
  return result;
});
```

## Monitoring Queries

### Filter by Flow Name

View traces for a specific flow:

```
genkit.flow.name = "autoDispatch"
```

### Filter by Company ID

View traces for a specific company (multi-tenancy):

```
nexus.company_id = "comp_abc123"
```

### Filter by Status

View only failed flows:

```
genkit.flow.status = "error"
```

### Filter by Latency

View slow flows (> 5 seconds):

```
genkit.flow.latency_ms > 5000
```

### Filter by Cost

View expensive flows (> $0.01):

```
genkit.flow.cost_usd > 0.01
```

## Monitoring Dashboard

### Key Metrics to Track

1. **Flow Latency**
   - P50: Median latency
   - P95: 95th percentile latency
   - P99: 99th percentile latency

2. **Token Usage**
   - Total tokens per flow
   - Input vs output tokens
   - Cost per flow

3. **Error Rate**
   - Failed flows percentage
   - Error types
   - Error frequency

4. **LLM Calls**
   - Number of LLM calls per flow
   - Most used models
   - Average tokens per call

### Setting Up Alerts

1. In Firebase Console, go to **Performance** > **Alerts**
2. Create alert for:
   - Flow latency > 10 seconds
   - Error rate > 5%
   - Cost per day > $10

## Troubleshooting

### No Traces Appearing

**Problem**: Traces are not showing up in Firebase Console

**Solutions**:
1. Verify `FIREBASE_PROJECT_ID` is set correctly in `.env`
2. Check that `ENABLE_GENKIT_TRACING` is not set to `false`
3. Ensure Firebase Performance Monitoring is enabled
4. Check for errors in application logs: `OpenTelemetry failed to initialize`
5. Verify network connectivity to Firebase Cloud Monitoring

### Traces Are Incomplete

**Problem**: Traces are missing some spans

**Solutions**:
1. Check that all async operations are awaited
2. Verify that `withSpan()` is used for all operations
3. Ensure proper error handling (spans end on errors)
4. Check for unhandled promise rejections

### High Memory Usage

**Problem**: Tracing causes high memory usage

**Solutions**:
1. Reduce sampling rate (not currently supported, coming soon)
2. Disable tracing for development: `ENABLE_GENKIT_TRACING=false`
3. Use shorter trace timeouts
4. Export traces less frequently

### Authentication Errors

**Problem**: Error exporting traces to Firebase

**Solutions**:
1. Verify Firebase project exists and is accessible
2. Check Google Cloud credentials
3. Ensure the service account has appropriate permissions:
   - `monitoring.timeSeries.create`
   - `cloudtrace.traces.patch`

## Best Practices

### 1. Always Use Traced Flows

Define all Genkit flows with `createTracedFlow()`:

```typescript
// Good
export const myFlow = createTracedFlow('myFlow', async (input, context) => {
  // Flow logic
});

// Bad (not traced)
export const myFlow = ai.defineFlow({ name: 'myFlow' }, async (input) => {
  // Flow logic
});
```

### 2. Include Context in All Spans

Always pass company and user context:

```typescript
await traceConvexFunction('mutation', 'myMutation', fn, {
  companyId: args.companyId,  // Required
  userId: ctx.userId,         // Required
  args,                       // Optional
});
```

### 3. Record Tool Invocations

Log all tool calls for observability:

```typescript
context.telemetry.recordToolInvocation({
  toolName: 'getActiveDrivers',
  input: { companyId },
  output: drivers,
  latencyMs: Date.now() - startTime,
  success: true,
});
```

### 4. Capture Token Usage

Always track token usage for cost monitoring:

```typescript
context.telemetry.recordLLMCall({
  modelName: 'gemini-2.0-flash-exp',
  promptTokens: response.usageMetadata.promptTokenCount,
  completionTokens: response.usageMetadata.candidatesTokenCount,
  totalTokens: response.usageMetadata.totalTokenCount,
  latencyMs: Date.now() - startTime,
});
```

### 5. Set Meaningful Span Names

Use descriptive span names:

```typescript
// Good
withSpan('convex.query.getActiveDrivers', fn)

// Bad
withSpan('query', fn)
```

### 6. Add Span Events for Key Events

Record important events:

```typescript
addSpanEvent('flow.optimization.start', { shipmentCount: 10 });
addSpanEvent('flow.optimization.complete', { recommendations: 3 });
```

### 7. Handle Errors Properly

Always record errors in spans:

```typescript
try {
  return await operation();
} catch (error) {
  recordSpanError(error, {
    'operation.name': 'myOperation',
    'operation.context': JSON.stringify(context),
  });
  throw error;
}
```

## Additional Resources

### Firebase Documentation

- [Firebase Performance Monitoring](https://firebase.google.com/docs/perf-mon)
- [Firebase Trace View](https://firebase.google.com/docs/perf-mon/trace-view)
- [Firebase Cloud Monitoring](https://cloud.google.com/monitoring/docs)

### OpenTelemetry Documentation

- [OpenTelemetry JavaScript](https://opentelemetry.io/docs/instrumentation/js/)
- [Trace Semantic Conventions](https://opentelemetry.io/docs/reference/specification/trace/semantic_conventions/)
- [OTLP Specification](https://opentelemetry.io/docs/reference/specification/protocol/otlp/)

### Genkit Documentation

- [Genkit Observability](https://firebase.google.com/docs/genkit/observability)
- [Genkit Tracing](https://firebase.google.com/docs/genkit/telemetry)

## Support

For issues or questions:

1. Check Firebase Console logs for detailed error messages
2. Review application logs for OpenTelemetry initialization messages
3. Verify environment variables are set correctly
4. Consult this troubleshooting guide
5. Check Firebase and Genkit documentation

## Quick Reference

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GEMINI_API_KEY` | Yes | - | Google AI API key |
| `FIREBASE_PROJECT_ID` | Yes | - | Firebase project ID |
| `ENABLE_GENKIT_TRACING` | No | `true` | Enable/disable tracing |
| `NODE_ENV` | No | `development` | Environment |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | No | Firebase endpoint | OTLP export endpoint |

### Firebase Console URLs

```
Performance: https://console.firebase.google.com/project/{PROJECT_ID}/performance
Traces: https://console.firebase.google.com/project/{PROJECT_ID}/performance/traces
Logs: https://console.firebase.google.com/project/{PROJECT_ID}/logs
Dashboard: https://console.firebase.google.com/project/{PROJECT_ID}/overview
```

### Common Span Attributes

| Attribute | Description | Example |
|-----------|-------------|---------|
| `genkit.flow.name` | Flow name | `autoDispatch` |
| `genkit.trace_id` | Trace ID | `nexus_trace_1234567890_abc123` |
| `nexus.company_id` | Company ID | `comp_abc123` |
| `nexus.user_id` | User ID | `user_xyz789` |
| `llm.model_name` | Model name | `gemini-2.0-flash-exp` |
| `llm.tokens` | Token count | `1500` |
| `genkit.flow.latency_ms` | Flow latency | `2345` |
| `genkit.flow.status` | Flow status | `success` |

---

**Last Updated**: 2025-01-16
**Version**: 1.0.0
