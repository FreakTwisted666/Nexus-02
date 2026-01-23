# NEXUS Common Patterns

This document describes common patterns used throughout the NEXUS codebase.

## Multi-Tenancy Pattern

Every Convex function must scope data by company:

```typescript
export default query(async (ctx, args) => {
  const identity = await ctx.auth.getUserIdentity();
  const company = await ctx.runQuery("companies:getByUser", { userId: identity.subject });
  return await ctx.runQuery("shipments:list", { companyId: company._id });
});
```

## AI Cost Tracking Pattern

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

## Fraud Detection Pattern

### Teleportation Detection
Speed > 200 km/h indicates impossible GPS movement:

```typescript
// Speed > 200 km/h indicates teleportation fraud
const distance = haversineDistance(prev.lat, prev.lng, curr.lat, curr.lng);
const timeDiff = (curr.timestamp - prev.timestamp) / 1000; // seconds
const speed = (distance / timeDiff) * 3.6; // km/h

if (speed > 200) {
  return { isFraudulent: true, fraudType: 'teleportation', evidence: `Speed: ${speed} km/h` };
}
```

## Offline Support Pattern (Driver App)

### Cache Route Data
```typescript
const routeData = await ctx.runQuery('routes:get', { routeId });
await AsyncStorage.setItem('cached-route', JSON.stringify(routeData));
```

### Queue POD for Sync
```typescript
const pod = { photo, signature, location, timestamp };
const queued = await AsyncStorage.getItem('pending-pods') || '[]';
await AsyncStorage.setItem('pending-pods', JSON.stringify([...queued, pod]));
```

### Background Sync
```typescript
setInterval(async () => {
  if (isConnected) {
    const pending = await AsyncStorage.getItem('pending-pods');
    if (pending) await syncPODs(JSON.parse(pending));
  }
}, 60000);
```

## API Response Pattern

```typescript
interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  meta?: {
    total: number
    page: number
    limit: number
  }
}
```

## Custom Hooks Pattern

```typescript
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(handler)
  }, [value, delay])

  return debouncedValue
}
```

## Repository Pattern (for data access)

```typescript
interface Repository<T> {
  findAll(filters?: Filters): Promise<T[]>
  findById(id: string): Promise<T | null>
  create(data: CreateDto): Promise<T>
  update(id: string, data: UpdateDto): Promise<T>
  delete(id: string): Promise<void>
}
```

## Genkit Tool Definition Pattern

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

## Genkit Flow Definition Pattern

```typescript
export const myFlow = ai.defineFlow(
  {
    name: 'myFlow',
    inputSchema: z.object({ ... }),
    outputSchema: z.object({ ... }),
  },
  async (input, flowContext) => {
    // Flow implementation
  }
);
```

## Convex Query/Mutation Pattern

```typescript
import { v } from 'convex/values';

export const myQuery = query({
  args: {
    companyId: v.id('companies'),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    return await ctx.db.query('shipments')
      .withIndex('by_company', q => q.eq('companyId', args.companyId))
      .collect();
  },
});
```

## Error Handling Pattern

```typescript
try {
  const result = await riskyOperation();
  return result;
} catch (error) {
  console.error('Operation failed:', error);
  throw new Error('Detailed user-friendly message');
}
```

## Input Validation Pattern

```typescript
import { z } from 'zod';

const schema = z.object({
  email: z.string().email(),
  age: z.number().int().min(0).max(150)
});

const validated = schema.parse(input);
```
