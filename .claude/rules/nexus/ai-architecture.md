---
paths:
  - "ai/**/*.ts"
  - "ai/**/*.md"
  - "convex/ai/**/*.ts"
---

# NEXUS AI Architecture (Genkit)

## AI Module Structure

The `ai/` directory contains:

```
ai/
├── genkit.config.ts    # Genkit initialization and plugin config
├── flows/              # AI business logic
│   ├── autoDispatch.ts    # Auto-dispatch flow
│   ├── fraudDetection.ts  # Fraud detection flow
│   ├── predictiveMaintenance.ts  # Predictive maintenance flow
│   └── managerAssistant.ts  # Conversational agent
├── tools/              # Reusable functions for flows
│   ├── convexTools.ts     # Convex access tools
│   └── mapTools.ts        # Maps/routing tools
├── prompts/            # DotPrompt template files
└── rag/                # Vector store and document processing
```

## Core Flows

### 1. Auto-Dispatch Flow (`autoDispatchFlow`)

Assigns shipments to drivers optimally based on location, traffic, capacity.

**Input Schema:**
```typescript
{
  companyId: string;
  timeWindow: string;      // e.g. "2 hours"
  maxRecommendations: number;  // default 3
}
```

**Output Schema:**
```typescript
{
  recommendations: Array<{
    shipmentId: string;
    driverId: string;
    driverName: string;
    confidence: number;     // 0-1
    reasoning: string;
    estimatedCompletion: string;
    route: {
      distance: number;
      duration: number;
      trafficDelay: number;
    };
  }>;
  alternativeOptions: Array<{
    scenario: string;
    tradeoffs: string;
  }>;
  reasoning: string;
  tokensUsed: number;
}
```

### 2. Fraud Detection Flow (`fraudDetectionFlow`)

Analyzes GPS logs for anomalies (teleportation, mock locations).

**Key Detection Methods:**
- **Teleportation Detection**: Speed > 200 km/h indicates impossible movement
- **Mock Location**: Check `isMockLocation` flag in GPS logs
- **VPN Detection**: Check `isVPNDetected` flag

### 3. Predictive Maintenance Flow (`predictiveMaintenanceFlow`)

Predicts vehicle service needs using RAG on knowledge base.

### 4. Manager Assistant Flow (`managerAssistantFlow`)

Conversational agent for natural language fleet queries.

## Flow Structure Pattern

```typescript
import { ai } from '@genkit-ai/ai';
import { z } from 'zod';

export const myFlow = ai.defineFlow(
  {
    name: 'myFlow',
    inputSchema: z.object({ ... }),
    outputSchema: z.object({ ... }),
  },
  async (input, flowContext) => {
    // Flow implementation
    // Use flowContext.runQuery() and flowContext.runMutation()
    // to access Convex data
  }
);
```

## Tools (Convex Bridge)

Tools are LLM-callable functions that access Convex data:

### Available Tools

| Tool | Purpose |
|------|---------|
| **getUnassignedShipments** | Retrieves pending shipments needing driver assignment |
| **getActiveDrivers** | Retrieves available drivers with real-time GPS locations |
| **calculateRouteDistance** | Calculates driving distance/time via OpenRouteService |
| **checkGeofenceViolation** | Validates if GPS is within acceptable range |

### Tool Definition Pattern

```typescript
export const getActiveDrivers = ai.defineTool(
  {
    name: 'getActiveDrivers',
    description: 'Retrieves drivers available for assignment',
    inputSchema: z.object({ companyId: z.string() }),
    outputSchema: z.array(z.object({ ... })),
  },
  async ({ companyId }, context) => {
    return await context.runQuery('drivers:listActive', { companyId });
  }
);
```

## AI Cost Tracking

Every Genkit flow execution must log to `ai_workflow_runs`:

```typescript
await flowContext.runMutation('ai_workflow_runs:create', {
  companyId: input.companyId,
  flowName: 'autoDispatchFlow',
  input,
  output: result.output,
  model: 'gemini-2.0-flash',
  tokensUsed: { input: 100, output: 200, total: 300 },
  costUSD: 0.0017,
  latencyMs: Date.now() - startTime,
  status: 'success',
  traceId: flowContext.traceId,
  triggeredBy: flowContext.userId,
  timestamp: Date.now(),
});
```

## Validation Rules

- **All Genkit flow inputs/outputs must use Zod schemas**
- **All flows must have OpenTelemetry tracing enabled**
- **All flows must log to `ai_workflow_runs` table**
- **All flows must include docstrings**

## Testing Genkit Flows

```bash
# Start Genkit Developer UI
genkit start -- npx tsx ai/flows/autoDispatch.ts

# Run specific flow tests
npm run test:genkit
```

## Development Workflow

1. **Create/modify flow** in `ai/flows/`
2. **Add/update tests** in `ai/flows/__tests__/`
3. **Test in Genkit Dev UI**: `genkit start`
4. **Verify logging** to `ai_workflow_runs`
5. **Check trace** in Firebase Console
