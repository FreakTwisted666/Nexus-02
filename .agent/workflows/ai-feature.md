---
description: Implement a new AI/Genkit flow with tools, Convex integration, and testing
---

# AI Feature Implementation Workflow

This workflow guides the implementation of new AI features using Genkit flows in
the NEXUS platform.

## Prerequisites

- Convex backend is initialized (`npx convex dev` running)
- Genkit config exists at `ai/genkit.config.ts`
- Google AI API key is configured

---

## Steps

### 1. Define Flow Schema

Create input/output schemas in `ai/schemas/`:

```typescript
// ai/schemas/myFlowSchemas.ts
import { z } from "zod";

export const MyFlowInputSchema = z.object({
    companyId: z.string(),
    // ... other inputs
});

export const MyFlowOutputSchema = z.object({
    result: z.string(),
    confidence: z.number(),
    // ... other outputs
});
```

// turbo

### 2. Create Genkit Tools

Implement tools in `ai/tools/` that the flow will use:

```typescript
// ai/tools/myTools.ts
import { defineTool } from "@genkit-ai/core";
import { z } from "zod";

export const myTool = defineTool(
    {
        name: "myTool",
        description: "Description for the LLM",
        inputSchema: z.object({/* ... */}),
        outputSchema: z.object({/* ... */}),
    },
    async (input) => {
        // Tool implementation
    },
);
```

### 3. Implement Flow Logic

Create the flow in `ai/flows/`:

```typescript
// ai/flows/myFlow.ts
import { defineFlow } from "@genkit-ai/flow";
import { gemini15Flash } from "@genkit-ai/googleai";
import {
    MyFlowInputSchema,
    MyFlowOutputSchema,
} from "../schemas/myFlowSchemas";
import { myTool } from "../tools/myTools";

export const myFlow = defineFlow(
    {
        name: "myFlow",
        inputSchema: MyFlowInputSchema,
        outputSchema: MyFlowOutputSchema,
    },
    async (input) => {
        const result = await generate({
            model: gemini15Flash,
            tools: [myTool],
            prompt: `Your prompt here...`,
            output: { schema: MyFlowOutputSchema },
        });
        return result.output();
    },
);
```

// turbo

### 4. Add Convex Action Wrapper

Expose the flow via Convex in `convex/ai.ts`:

```typescript
// convex/ai.ts
import { action } from "./_generated/server";
import { v } from "convex/values";
import { myFlow } from "../ai/flows/myFlow";

export const runMyFlow = action({
    args: { companyId: v.string() },
    handler: async (ctx, args) => {
        // Auth check
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized");

        // Run flow
        const result = await myFlow(args);

        // Log to ai_workflow_runs for cost tracking
        await ctx.runMutation(internal.aiWorkflowRuns.log, {
            flowName: "myFlow",
            companyId: args.companyId,
            tokensUsed: result.tokensUsed,
            durationMs: result.durationMs,
        });

        return result;
    },
});
```

### 5. Write Unit Tests

Create tests in `ai/__tests__/`:

```typescript
// ai/__tests__/myFlow.test.ts
import { describe, expect, it, vi } from "vitest";
import { myFlow } from "../flows/myFlow";

describe("myFlow", () => {
    it("should return valid output", async () => {
        const result = await myFlow({
            companyId: "test-company",
        });

        expect(result.confidence).toBeGreaterThan(0);
    });
});
```

// turbo

### 6. Update Documentation

Add flow documentation to `ai/SPEC.md`:

```markdown
## myFlow

**Purpose**: [Description]

**Input**: `{ companyId: string, ... }`

**Output**: `{ result: string, confidence: number, ... }`

**Tools Used**: myTool

**Usage Example**: \`\`\`typescript const result = await runMyFlow({ companyId:
'abc123' }); \`\`\`
```

---

## Verification Checklist

- [ ] Flow schema validates input/output correctly
- [ ] Tools return expected data from Convex
- [ ] Flow generates valid structured output
- [ ] Convex action enforces authentication
- [ ] Cost tracking logs to `ai_workflow_runs`
- [ ] Unit tests pass
- [ ] Documentation updated
