---
description: Implement a new Convex feature with schema, queries, mutations, and actions
---

# Convex Feature Implementation Workflow

End-to-end workflow for adding new backend features to the Convex database.

## Prerequisites

- Convex dev server running (`npx convex dev`)
- Schema defined in `convex/schema.ts`

---

## Steps

### 1. Update Schema (if needed)

Add new tables or fields to `convex/schema.ts`:

```typescript
// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
    myNewTable: defineTable({
        companyId: v.string(),
        name: v.string(),
        status: v.union(v.literal("active"), v.literal("inactive")),
        createdAt: v.number(),
    })
        .index("by_company", ["companyId"])
        .index("by_status", ["status"]),
});
```

// turbo

### 2. Create Query Functions

Add queries in the appropriate module:

```typescript
// convex/myModule.ts
import { query } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
    args: { companyId: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("myNewTable")
            .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
            .collect();
    },
});
```

// turbo

### 3. Create Mutation Functions

Add mutations for data modifications:

```typescript
export const create = mutation({
    args: {
        companyId: v.string(),
        name: v.string(),
    },
    handler: async (ctx, args) => {
        // Auth check
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized");

        return await ctx.db.insert("myNewTable", {
            ...args,
            status: "active",
            createdAt: Date.now(),
        });
    },
});

export const update = mutation({
    args: {
        id: v.id("myNewTable"),
        name: v.optional(v.string()),
        status: v.optional(v.union(v.literal("active"), v.literal("inactive"))),
    },
    handler: async (ctx, args) => {
        const { id, ...updates } = args;
        return await ctx.db.patch(id, updates);
    },
});
```

### 4. Add Actions (for external APIs)

If the feature needs external API calls:

```typescript
export const externalSync = action({
    args: { id: v.id("myNewTable") },
    handler: async (ctx, args) => {
        // Fetch from external API
        const response = await fetch("https://api.example.com/...");
        const data = await response.json();

        // Update via mutation
        await ctx.runMutation(internal.myModule.update, {
            id: args.id,
            ...data,
        });

        return { success: true };
    },
});
```

// turbo

### 5. Export from Convex API

Ensure exports in `convex/_generated/api.d.ts` are generated:

```bash
npx convex dev
```

### 6. Create React Hooks (if applicable)

Add typed hooks for frontend consumption:

```typescript
// hooks/useMyFeature.ts
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

export function useMyFeature(companyId: string) {
    const items = useQuery(api.myModule.list, { companyId });
    const create = useMutation(api.myModule.create);
    const update = useMutation(api.myModule.update);

    return { items, create, update };
}
```

---

## Verification

- [ ] Schema compiles without errors
- [ ] Queries return expected data shape
- [ ] Mutations enforce auth and validation
- [ ] Indexes are used for performant queries
- [ ] TypeScript types are generated correctly
