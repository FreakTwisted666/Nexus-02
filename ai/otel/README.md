# OpenTelemetry Tracing Module

Complete distributed tracing infrastructure for NEXUS AI workflows with Firebase Cloud Monitoring integration.

## Overview

This module provides automatic tracing for:
- Genkit AI flows (auto-dispatch, fraud detection, etc.)
- Convex functions (queries, mutations, actions)
- LLM model calls (token tracking, latency)
- Tool invocations
- External API calls

## Installation

Dependencies are already installed in the AI module:

```bash
cd ai
npm install @opentelemetry/api @opentelemetry/sdk-node @opentelemetry/exporter-trace-otlp-grpc @opentelemetry/resources @opentelemetry/semantic-conventions
```

## Configuration

Set up your `.env` file in the `ai/` directory:

```bash
# Required
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXX
FIREBASE_PROJECT_ID=nexus-fleet-prod

# Optional
ENABLE_GENKIT_TRACING=true
NODE_ENV=development
```

## Usage

### For Genkit Flows

```typescript
import { createTracedFlow } from '../otel';
import { z } from 'zod';

const inputSchema = z.object({
  companyId: z.string(),
  timeWindow: z.string(),
});

export const autoDispatchFlow = createTracedFlow(
  'autoDispatch',
  async (input, context) => {
    // Your flow logic here
    const drivers = await context.runQuery('drivers:listActive', input);

    // Record LLM call
    context.telemetry.recordLLMCall({
      modelName: 'gemini-2.0-flash-exp',
      promptTokens: 1000,
      completionTokens: 500,
      totalTokens: 1500,
      latencyMs: 1500,
    });

    return { recommendations: [] };
  }
);
```

### For Convex Functions

```typescript
import { traceQuery, traceMutation, traceAction } from '../otel';

// Query
export const getShipments = traceQuery('getShipments', async (ctx, args) => {
  return await ctx.runQuery('shipments:list', args);
});

// Mutation
export const updateShipment = traceMutation('updateShipment', async (ctx, args) => {
  return await ctx.runMutation('shipments:update', args);
});

// Action with Genkit flow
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

### Manual Tracing

```typescript
import { withSpan, setSpanAttribute, addSpanEvent } from '../otel';

async function myFunction() {
  return withSpan('custom.operation', async () => {
    setSpanAttribute('custom.attr', 'value');
    addSpanEvent('custom.event', { key: 'value' });
    return result;
  });
}
```

## Viewing Traces

Traces are automatically exported to Firebase Performance Monitoring:

1. Go to Firebase Console: https://console.firebase.google.com/
2. Select your project
3. Navigate to **Performance** > **Traces**
4. Filter by `service.name = nexus-ai-workflows`

### Trace Attributes

Each trace includes:
- `genkit.flow.name` - Flow name
- `genkit.trace_id` - Unique trace identifier
- `nexus.company_id` - Company ID (multi-tenancy)
- `nexus.user_id` - User who triggered the flow
- `llm.model_name` - Model used
- `llm.tokens` - Token usage
- `genkit.flow.latency_ms` - Flow duration

## Verification

Run the verification script to ensure tracing is working:

```bash
cd ai
npx tsx otel/verify.ts
```

This will test:
- Configuration validation
- Tracer initialization
- Span creation
- Trace ID generation
- Span attributes and events
- Error recording

## Module Structure

```
ai/otel/
├── index.ts           # Main exports
├── tracer.ts          # Core OpenTelemetry setup
├── decorators.ts      # Convex function wrappers
├── instrumentation.ts # Genkit flow instrumentation
├── verify.ts          # Verification script
└── README.md          # This file
```

## API Reference

### Core Functions

#### `createTracedFlow(name, flowFn, options)`
Creates a Genkit flow with automatic tracing.

**Parameters:**
- `name`: Flow name
- `flowFn`: Flow function
- `options`: { defaultModel, captureTokens, captureCost }

**Returns:** Traced flow function

#### `traceQuery(name, queryFn)`
Wraps a Convex query with tracing.

#### `traceMutation(name, mutationFn)`
Wraps a Convex mutation with tracing.

#### `traceAction(name, actionFn)`
Wraps a Convex action with tracing.

### Utility Functions

#### `withSpan(name, fn, attributes)`
Creates a custom span for any operation.

#### `setSpanAttribute(key, value)`
Sets an attribute on the current span.

#### `addSpanEvent(name, attributes)`
Adds an event to the current span.

#### `recordSpanError(error, attributes)`
Records an error on the current span.

#### `generateTraceId()`
Generates a unique trace ID.

#### `getCurrentTraceId()`
Gets the current trace ID from the active span.

## Troubleshooting

### No traces appearing

1. Check that `FIREBASE_PROJECT_ID` is set correctly
2. Verify `ENABLE_GENKIT_TRACING` is not `false`
3. Ensure Firebase Performance Monitoring is enabled
4. Check application logs for errors

### Traces are incomplete

1. Ensure all async operations are awaited
2. Verify proper error handling
3. Check for unhandled promise rejections

### Authentication errors

1. Verify Firebase project exists
2. Check Google Cloud credentials
3. Ensure service account has proper permissions

## Documentation

For detailed monitoring documentation, see:
- `docs/monitoring.md` - Complete monitoring guide
- Firebase Console: https://console.firebase.google.com/
- OpenTelemetry Docs: https://opentelemetry.io/docs/

## License

ISC
