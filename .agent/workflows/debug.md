---
description: Systematic debugging workflow for TypeScript, Convex, and React Native errors
---

# Debug Workflow

Systematic approach to diagnosing and fixing errors in the NEXUS stack.

## Steps

// turbo

### 1. Identify Error Type

Classify the error:

| Type           | Source           | Example                         |
| -------------- | ---------------- | ------------------------------- |
| **TypeScript** | `tsc --noEmit`   | Type mismatch, missing imports  |
| **Convex**     | `npx convex dev` | Schema validation, query errors |
| **Runtime**    | Console/Logs     | Null reference, API failures    |
| **Build**      | `expo build`     | Metro bundler, native modules   |

// turbo

### 2. Reproduce Consistently

Document reproduction steps:

```markdown
## Bug Report

**Error**: [exact error message] **File**: [file path] **Line**: [line number]
**Steps**:

1. [action 1]
2. [action 2]
3. [error occurs]
```

### 3. Check Common Causes

**TypeScript Errors**:

```bash
# Run type check
npx tsc --noEmit

# Check for circular imports
npx madge --circular --extensions ts,tsx .
```

**Convex Errors**:

```bash
# Regenerate types
npx convex dev

# Check schema consistency
# Verify index names match query usage
```

**React Native Errors**:

```bash
# Clear cache
npx expo start -c

# Check for native module issues
npx expo doctor
```

// turbo

### 4. Isolate the Problem

Use binary search debugging:

1. Comment out half the code
2. Check if error persists
3. Narrow down to specific lines
4. Identify root cause

### 5. Apply Fix

**Before fixing**:

- [ ] Understand WHY the error occurred
- [ ] Check if fix could break other code
- [ ] Consider edge cases

**After fixing**:

- [ ] Run type check: `npx tsc --noEmit`
- [ ] Run tests if applicable
- [ ] Test the specific flow manually

### 6. Document Resolution

Add to Brain MCP memory:

```
mcp_brain-mcp_agentos_memory(
  action: 'remember',
  key: 'bugfix_<date>_<component>',
  value: 'Problem: X, Solution: Y, Root cause: Z'
)
```

---

## Quick Commands

```bash
# TypeScript check
npx tsc --noEmit

# Convex sync
npx convex dev

# Clear Expo cache
npx expo start -c

# Check React Native doctor
npx expo doctor

# View Convex logs
npx convex logs
```

## Common Fixes

| Error                        | Fix                                  |
| ---------------------------- | ------------------------------------ |
| `Cannot find module`         | Check imports, run `npm install`     |
| `Type X is not assignable`   | Fix type definition or add assertion |
| `Convex: Document not found` | Check ID validity, handle null case  |
| `Metro bundler error`        | Clear cache, restart dev server      |
